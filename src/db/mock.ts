import { getTableColumns, getTableName, is, SQL } from 'drizzle-orm';
import { PgColumn, PgDialect, PgTable } from 'drizzle-orm/pg-core';
import * as schema from './schema.ts';

const dialect = new PgDialect();

type Row = Record<string, any>;

interface TableMeta {
  name: string;
  table: PgTable;
  columns: Record<string, PgColumn>;
  sqlToJs: Map<string, string>;
  jsToSql: Map<string, string>;
  hasSerialId: boolean;
}

const tableMetaByName = new Map<string, TableMeta>();
const tableMetaByRef = new Map<object, TableMeta>();

function registerSchemaTables() {
  if (tableMetaByName.size > 0) return;
  for (const value of Object.values(schema)) {
    if (value && typeof value === 'object' && is(value as any, PgTable)) {
      const table = value as PgTable;
      const name = getTableName(table);
      const columns = getTableColumns(table) as Record<string, PgColumn>;
      const sqlToJs = new Map<string, string>();
      const jsToSql = new Map<string, string>();
      let hasSerialId = false;

      for (const [jsKey, col] of Object.entries(columns)) {
        sqlToJs.set(col.name, jsKey);
        jsToSql.set(jsKey, col.name);
        if (jsKey === 'id' && col.columnType === 'PgSerial') {
          hasSerialId = true;
        }
      }

      const meta: TableMeta = {
        name,
        table,
        columns,
        sqlToJs,
        jsToSql,
        hasSerialId,
      };
      tableMetaByName.set(name, meta);
      tableMetaByRef.set(table, meta);
    }
  }
}

function getMeta(table: PgTable): TableMeta {
  registerSchemaTables();
  const meta = tableMetaByRef.get(table);
  if (!meta) {
    throw new Error(`Unknown table in mock DB: ${getTableName(table)}`);
  }
  return meta;
}

// --- SQL Expression Evaluator over Drizzle PgDialect output ---
type JoinedRow = Record<string, Row | null>; // tableName -> row

interface Token {
  type: 'ident' | 'param' | 'number' | 'string' | 'op' | 'punct';
  value: string;
}

function tokenizeSql(sqlStr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  while (i < sqlStr.length) {
    const ch = sqlStr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let val = '';
      while (j < sqlStr.length && sqlStr[j] !== '"') {
        val += sqlStr[j++];
      }
      tokens.push({ type: 'ident', value: val });
      i = j + 1;
      continue;
    }
    if (ch === "'") {
      let j = i + 1;
      let val = '';
      while (j < sqlStr.length) {
        if (sqlStr[j] === "'" && sqlStr[j + 1] === "'") {
          val += "'";
          j += 2;
        } else if (sqlStr[j] === "'") {
          break;
        } else {
          val += sqlStr[j++];
        }
      }
      tokens.push({ type: 'string', value: val });
      i = j + 1;
      continue;
    }
    if (ch === '$') {
      let j = i + 1;
      while (j < sqlStr.length && /\d/.test(sqlStr[j])) j++;
      tokens.push({ type: 'param', value: sqlStr.slice(i + 1, j) });
      i = j;
      continue;
    }
    if (/\d/.test(ch)) {
      let j = i;
      while (j < sqlStr.length && /[\d.]/.test(sqlStr[j])) j++;
      tokens.push({ type: 'number', value: sqlStr.slice(i, j) });
      i = j;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let j = i;
      while (j < sqlStr.length && /[a-zA-Z0-9_]/.test(sqlStr[j])) j++;
      tokens.push({ type: 'ident', value: sqlStr.slice(i, j).toLowerCase() });
      i = j;
      continue;
    }
    const two = sqlStr.slice(i, i + 2);
    if (['!=', '<>', '<=', '>=', '::'].includes(two)) {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }
    if (['=', '<', '>', '+', '-', '*', '/'].includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (['(', ')', ',', '.'].includes(ch)) {
      tokens.push({ type: 'punct', value: ch });
      i++;
      continue;
    }
    i++;
  }
  return tokens;
}

function evalSqlExpr(sqlStr: string, params: unknown[], joined: JoinedRow): any {
  const tokens = tokenizeSql(sqlStr);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseOr(): any {
    let left = parseAnd();
    while (peek()?.type === 'ident' && peek()?.value === 'or') {
      consume();
      const right = parseAnd();
      left = Boolean(left) || Boolean(right);
    }
    return left;
  }

  function parseAnd(): any {
    let left = parseNot();
    while (peek()?.type === 'ident' && peek()?.value === 'and') {
      consume();
      const right = parseNot();
      left = Boolean(left) && Boolean(right);
    }
    return left;
  }

  function parseNot(): any {
    if (peek()?.type === 'ident' && peek()?.value === 'not') {
      consume();
      return !parseNot();
    }
    return parseComparison();
  }

  function compareVals(a: any, b: any): number {
    const va = a instanceof Date ? a.getTime() : a;
    const vb = b instanceof Date ? b.getTime() : b;
    if (va < vb) return -1;
    if (va > vb) return 1;
    return 0;
  }

  function equalsVal(a: any, b: any): boolean {
    if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
    if (a instanceof Date) return a.getTime() === new Date(b).getTime();
    if (b instanceof Date) return new Date(a).getTime() === b.getTime();
    return a === b;
  }

  function parseComparison(): any {
    let left = parseAdd();
    const tok = peek();
    if (!tok) return left;

    if (tok.type === 'ident' && tok.value === 'is') {
      consume();
      let negate = false;
      if (peek()?.type === 'ident' && peek()?.value === 'not') {
        consume();
        negate = true;
      }
      if (peek()?.type === 'ident' && peek()?.value === 'null') {
        consume();
        const isN = left === null || left === undefined;
        return negate ? !isN : isN;
      }
    }

    if (tok.type === 'ident' && tok.value === 'in') {
      consume();
      if (peek()?.value === '(') consume();
      const items: any[] = [];
      while (peek() && peek()?.value !== ')') {
        items.push(parseAdd());
        if (peek()?.value === ',') consume();
      }
      if (peek()?.value === ')') consume();
      return items.some((x) => equalsVal(left, x));
    }

    if (tok.type === 'op' && ['=', '!=', '<>', '<', '<=', '>', '>='].includes(tok.value)) {
      consume();
      const right = parseAdd();
      if (left === null || left === undefined || right === null || right === undefined) {
        if (tok.value === '!=' || tok.value === '<>') return left !== right;
        return false;
      }
      switch (tok.value) {
        case '=':
          return equalsVal(left, right);
        case '!=':
        case '<>':
          return !equalsVal(left, right);
        case '<':
          return compareVals(left, right) < 0;
        case '<=':
          return compareVals(left, right) <= 0;
        case '>':
          return compareVals(left, right) > 0;
        case '>=':
          return compareVals(left, right) >= 0;
      }
    }

    return left;
  }

  function parseAdd(): any {
    let left = parseMul();
    while (peek()?.type === 'op' && (peek()?.value === '+' || peek()?.value === '-')) {
      const op = consume().value;
      const right = parseMul();
      left = op === '+' ? Number(left ?? 0) + Number(right ?? 0) : Number(left ?? 0) - Number(right ?? 0);
    }
    return left;
  }

  function parseMul(): any {
    let left = parsePrimary();
    while (peek()?.type === 'op' && (peek()?.value === '*' || peek()?.value === '/')) {
      const op = consume().value;
      const right = parsePrimary();
      left = op === '*' ? Number(left ?? 0) * Number(right ?? 0) : Number(left ?? 0) / Number(right ?? 1);
    }
    return left;
  }

  function parsePrimary(): any {
    const tok = peek();
    if (!tok) return undefined;

    if (tok.type === 'punct' && tok.value === '(') {
      consume();
      const val = parseOr();
      if (peek()?.value === ')') consume();
      return val;
    }

    if (tok.type === 'op' && tok.value === '-') {
      consume();
      return -Number(parsePrimary());
    }

    if (tok.type === 'param') {
      consume();
      const idx = Number(tok.value) - 1;
      return params[idx];
    }

    if (tok.type === 'number') {
      consume();
      return Number(tok.value);
    }

    if (tok.type === 'string') {
      consume();
      return tok.value;
    }

    if (tok.type === 'ident') {
      consume();
      if (tok.value === 'true') return true;
      if (tok.value === 'false') return false;
      if (tok.value === 'null') return null;

      if (peek()?.type === 'punct' && peek()?.value === '.') {
        consume();
        const colTok = consume();
        const tableName = tok.value;
        const colName = colTok.value;
        const meta = tableMetaByName.get(tableName);
        const jsKey = meta?.sqlToJs.get(colName) ?? colName;
        const row = joined[tableName];
        return row ? row[jsKey] : null;
      }

      // Bare column name fallback
      for (const [tableName, row] of Object.entries(joined)) {
        if (!row) continue;
        const meta = tableMetaByName.get(tableName);
        const jsKey = meta?.sqlToJs.get(tok.value) ?? tok.value;
        if (jsKey in row) return row[jsKey];
      }
      return undefined;
    }

    consume();
    return undefined;
  }

  return parseOr();
}

function cloneValue<T>(v: T): T {
  if (v === null || v === undefined || typeof v !== 'object') return v;
  if (v instanceof Date) return new Date(v.getTime()) as any;
  if (Array.isArray(v)) return v.map(cloneValue) as any;
  const out: Record<string, any> = {};
  for (const [k, val] of Object.entries(v)) {
    out[k] = cloneValue(val);
  }
  return out as T;
}

export function createMockDb() {
  registerSchemaTables();

  const tables = new Map<string, Row[]>();
  const sequences = new Map<string, number>();

  for (const name of tableMetaByName.keys()) {
    tables.set(name, []);
    sequences.set(name, 1);
  }

  function getRows(name: string): Row[] {
    let arr = tables.get(name);
    if (!arr) {
      arr = [];
      tables.set(name, arr);
      sequences.set(name, 1);
    }
    return arr;
  }

  function applyDefaults(meta: TableMeta, input: Row): Row {
    const row: Row = {};
    for (const [jsKey, col] of Object.entries(meta.columns)) {
      if (input[jsKey] !== undefined) {
        row[jsKey] = cloneValue(input[jsKey]);
      } else if (jsKey === 'id' && meta.hasSerialId) {
        const next = sequences.get(meta.name) || 1;
        sequences.set(meta.name, next + 1);
        row[jsKey] = next;
      } else if (col.hasDefault) {
        if (col.default !== undefined) {
          row[jsKey] = cloneValue(col.default);
        } else if (col.dataType === 'date') {
          row[jsKey] = new Date();
        } else {
          row[jsKey] = null;
        }
      } else {
        row[jsKey] = null;
      }
    }
    if (row.id !== null && row.id !== undefined && meta.hasSerialId) {
      const cur = sequences.get(meta.name) || 1;
      if (Number(row.id) >= cur) {
        sequences.set(meta.name, Number(row.id) + 1);
      }
    }
    return row;
  }

  function checkUniqueViolations(meta: TableMeta, candidate: Row, ignoreIdx = -1) {
    const existing = getRows(meta.name);
    for (let idx = 0; idx < existing.length; idx++) {
      if (idx === ignoreIdx) continue;
      const r = existing[idx];
      for (const [jsKey, col] of Object.entries(meta.columns)) {
        if (col.isUnique && candidate[jsKey] !== null && candidate[jsKey] !== undefined) {
          if (r[jsKey] === candidate[jsKey]) {
            const err: any = new Error(`duplicate key value violates unique constraint "${meta.name}_${jsKey}_unique"`);
            err.code = '23505';
            throw err;
          }
        }
      }
    }
  }

  function resolveFieldValue(expr: any, joined: JoinedRow): any {
    if (is(expr, PgColumn)) {
      const meta = getMeta(expr.table as PgTable);
      const jsKey = meta.sqlToJs.get(expr.name) ?? expr.name;
      const row = joined[meta.name];
      return row ? row[jsKey] : null;
    }
    if (is(expr, SQL)) {
      const q = dialect.sqlToQuery(expr);
      return evalSqlExpr(q.sql, q.params, joined);
    }
    return expr;
  }

  function createQueryRunner(): any {
    return {
      select(fields?: Record<string, any>) {
        let baseMeta: TableMeta | null = null;
        const joins: Array<{ type: 'inner' | 'left'; meta: TableMeta; on: SQL }> = [];
        let whereCond: SQL | undefined;
        let orderList: Array<any> = [];
        let limitNum: number | undefined;

        const builder: any = {
          from(table: PgTable) {
            baseMeta = getMeta(table);
            return builder;
          },
          innerJoin(table: PgTable, on: SQL) {
            joins.push({ type: 'inner', meta: getMeta(table), on });
            return builder;
          },
          leftJoin(table: PgTable, on: SQL) {
            joins.push({ type: 'left', meta: getMeta(table), on });
            return builder;
          },
          where(cond: SQL | undefined) {
            whereCond = cond;
            return builder;
          },
          orderBy(...orders: any[]) {
            orderList = orders;
            return builder;
          },
          limit(n: number) {
            limitNum = n;
            return builder;
          },
          execute(): Promise<any[]> {
            if (!baseMeta) return Promise.resolve([]);
            let joinedRows: JoinedRow[] = getRows(baseMeta.name).map((r) => ({
              [baseMeta!.name]: r,
            }));

            for (const j of joins) {
              const jRows = getRows(j.meta.name);
              const q = dialect.sqlToQuery(j.on);
              const nextJoined: JoinedRow[] = [];
              for (const left of joinedRows) {
                let matched = false;
                for (const right of jRows) {
                  const combined: JoinedRow = { ...left, [j.meta.name]: right };
                  if (evalSqlExpr(q.sql, q.params, combined)) {
                    nextJoined.push(combined);
                    matched = true;
                  }
                }
                if (!matched && j.type === 'left') {
                  nextJoined.push({ ...left, [j.meta.name]: null });
                }
              }
              joinedRows = nextJoined;
            }

            if (whereCond) {
              const q = dialect.sqlToQuery(whereCond);
              joinedRows = joinedRows.filter((jr) => Boolean(evalSqlExpr(q.sql, q.params, jr)));
            }

            // Aggregate detection (count(), COALESCE(SUM(...), 0)::int)
            if (fields) {
              const entries = Object.entries(fields);
              const hasAggregate = entries.some(([, expr]) => {
                if (!is(expr, SQL)) return false;
                const s = dialect.sqlToQuery(expr).sql.toLowerCase();
                return s.includes('count(') || s.includes('sum(');
              });
              if (hasAggregate) {
                const aggRow: Row = {};
                for (const [alias, expr] of entries) {
                  if (is(expr, SQL)) {
                    const q = dialect.sqlToQuery(expr);
                    const sLower = q.sql.toLowerCase();
                    if (sLower.includes('count(')) {
                      aggRow[alias] = joinedRows.length;
                    } else if (sLower.includes('sum(')) {
                      const m = q.sql.match(/sum\(([^)]+)\)/i);
                      if (m) {
                        const innerSql = m[1];
                        let total = 0;
                        for (const jr of joinedRows) {
                          total += Number(evalSqlExpr(innerSql, q.params, jr) || 0);
                        }
                        aggRow[alias] = Math.trunc(total);
                      } else {
                        aggRow[alias] = 0;
                      }
                    } else {
                      aggRow[alias] = joinedRows[0] ? resolveFieldValue(expr, joinedRows[0]) : null;
                    }
                  }
                }
                return Promise.resolve([aggRow]);
              }
            }

            if (orderList.length > 0) {
              const parsedOrders = orderList.map((ord) => {
                if (is(ord, SQL)) {
                  const q = dialect.sqlToQuery(ord);
                  const trimmed = q.sql.trim();
                  const isDesc = /\s+desc$/i.test(trimmed);
                  const exprSql = trimmed.replace(/\s+(asc|desc)$/i, '');
                  return { exprSql, params: q.params, dir: isDesc ? -1 : 1 };
                }
                if (is(ord, PgColumn)) {
                  const meta = getMeta(ord.table as PgTable);
                  return {
                    exprSql: `"${meta.name}"."${ord.name}"`,
                    params: [],
                    dir: 1,
                  };
                }
                return null;
              }).filter(Boolean) as Array<{ exprSql: string; params: unknown[]; dir: number }>;

              joinedRows.sort((a, b) => {
                for (const o of parsedOrders) {
                  const va = evalSqlExpr(o.exprSql, o.params, a);
                  const vb = evalSqlExpr(o.exprSql, o.params, b);
                  const na = va instanceof Date ? va.getTime() : va;
                  const nb = vb instanceof Date ? vb.getTime() : vb;
                  if (na === nb) continue;
                  if (na === null || na === undefined) return 1;
                  if (nb === null || nb === undefined) return -1;
                  if (na < nb) return -1 * o.dir;
                  if (na > nb) return 1 * o.dir;
                }
                return 0;
              });
            }

            if (limitNum !== undefined) {
              joinedRows = joinedRows.slice(0, limitNum);
            }

            const result = joinedRows.map((jr) => {
              if (!fields) {
                return cloneValue(jr[baseMeta!.name]!);
              }
              const out: Row = {};
              for (const [alias, expr] of Object.entries(fields)) {
                out[alias] = cloneValue(resolveFieldValue(expr, jr));
              }
              return out;
            });

            return Promise.resolve(result);
          },
          then(resolve: any, reject: any) {
            return builder.execute().then(resolve, reject);
          },
        };
        return builder;
      },

      insert(table: PgTable) {
        const meta = getMeta(table);
        let valuesList: Row[] = [];
        let conflictMode: 'none' | 'nothing' | 'update' = 'none';
        let conflictTarget: PgColumn | PgColumn[] | null = null;
        let conflictSet: Row | null = null;
        let shouldReturn = false;

        const builder: any = {
          values(v: Row | Row[]) {
            valuesList = Array.isArray(v) ? v : [v];
            return builder;
          },
          onConflictDoNothing(opts?: { target?: PgColumn | PgColumn[] }) {
            conflictMode = 'nothing';
            conflictTarget = opts?.target || null;
            return builder;
          },
          onConflictDoUpdate(opts: { target: PgColumn | PgColumn[]; set: Row }) {
            conflictMode = 'update';
            conflictTarget = opts.target;
            conflictSet = opts.set;
            return builder;
          },
          returning() {
            shouldReturn = true;
            return builder;
          },
          execute(): Promise<Row[]> {
            const store = getRows(meta.name);
            const affected: Row[] = [];

            const targetCols = conflictTarget
              ? Array.isArray(conflictTarget)
                ? conflictTarget
                : [conflictTarget]
              : [];
            const targetKeys = targetCols.map((c) => meta.sqlToJs.get(c.name) ?? c.name);

            for (const rawInput of valuesList) {
              let conflictIdx = -1;
              if (targetKeys.length > 0) {
                conflictIdx = store.findIndex((existing) =>
                  targetKeys.every((k) => existing[k] === rawInput[k])
                );
              } else if (conflictMode === 'nothing') {
                // Fallback: check any unique column
                conflictIdx = store.findIndex((existing) =>
                  Object.entries(meta.columns).some(
                    ([k, col]) => col.isUnique && rawInput[k] !== undefined && existing[k] === rawInput[k]
                  )
                );
              }

              if (conflictIdx !== -1) {
                if (conflictMode === 'nothing') {
                  continue;
                }
                if (conflictMode === 'update' && conflictSet) {
                  const targetRow = store[conflictIdx];
                  for (const [k, v] of Object.entries(conflictSet)) {
                    if (v !== undefined) {
                      targetRow[k] = is(v, SQL)
                        ? resolveFieldValue(v, { [meta.name]: targetRow })
                        : cloneValue(v);
                    }
                  }
                  affected.push(cloneValue(targetRow));
                  continue;
                }
              }

              const row = applyDefaults(meta, rawInput);
              checkUniqueViolations(meta, row);
              store.push(row);
              affected.push(cloneValue(row));
            }

            return Promise.resolve(shouldReturn ? affected : []);
          },
          then(resolve: any, reject: any) {
            return builder.execute().then(resolve, reject);
          },
        };
        return builder;
      },

      update(table: PgTable) {
        const meta = getMeta(table);
        let setValues: Row = {};
        let whereCond: SQL | undefined;
        let shouldReturn = false;

        const builder: any = {
          set(values: Row) {
            setValues = values;
            return builder;
          },
          where(cond: SQL) {
            whereCond = cond;
            return builder;
          },
          returning() {
            shouldReturn = true;
            return builder;
          },
          execute(): Promise<Row[]> {
            const store = getRows(meta.name);
            const q = whereCond ? dialect.sqlToQuery(whereCond) : null;
            const updated: Row[] = [];

            for (let idx = 0; idx < store.length; idx++) {
              const row = store[idx];
              const matches = q ? Boolean(evalSqlExpr(q.sql, q.params, { [meta.name]: row })) : true;
              if (!matches) continue;

              const nextRow = { ...row };
              for (const [k, v] of Object.entries(setValues)) {
                if (v !== undefined) {
                  nextRow[k] = is(v, SQL)
                    ? resolveFieldValue(v, { [meta.name]: row })
                    : cloneValue(v);
                }
              }
              checkUniqueViolations(meta, nextRow, idx);
              store[idx] = nextRow;
              updated.push(cloneValue(nextRow));
            }

            return Promise.resolve(shouldReturn ? updated : []);
          },
          then(resolve: any, reject: any) {
            return builder.execute().then(resolve, reject);
          },
        };
        return builder;
      },

      delete(table: PgTable) {
        const meta = getMeta(table);
        let whereCond: SQL | undefined;

        const builder: any = {
          where(cond: SQL) {
            whereCond = cond;
            return builder;
          },
          execute(): Promise<void> {
            const store = getRows(meta.name);
            const q = whereCond ? dialect.sqlToQuery(whereCond) : null;
            const kept: Row[] = [];
            const deletedIds: any[] = [];

            for (const row of store) {
              const matches = q ? Boolean(evalSqlExpr(q.sql, q.params, { [meta.name]: row })) : true;
              if (matches) {
                if (row.id !== undefined) deletedIds.push(row.id);
              } else {
                kept.push(row);
              }
            }
            tables.set(meta.name, kept);

            // Handle cascade deletes for productVariants -> inventory
            if (meta.name === 'product_variants' && deletedIds.length > 0) {
              const invRows = getRows('inventory');
              tables.set(
                'inventory',
                invRows.filter((ir) => !deletedIds.includes(ir.variantId))
              );
            }

            return Promise.resolve();
          },
          then(resolve: any, reject: any) {
            return builder.execute().then(resolve, reject);
          },
        };
        return builder;
      },

      async transaction<T>(fn: (tx: any) => Promise<T>): Promise<T> {
        const snapshotTables = new Map<string, Row[]>();
        for (const [k, v] of tables.entries()) {
          snapshotTables.set(k, v.map((r) => cloneValue(r)));
        }
        const snapshotSeq = new Map(sequences);

        try {
          return await fn(createQueryRunner());
        } catch (err) {
          tables.clear();
          for (const [k, v] of snapshotTables.entries()) {
            tables.set(k, v);
          }
          sequences.clear();
          for (const [k, v] of snapshotSeq.entries()) {
            sequences.set(k, v);
          }
          throw err;
        }
      },
    };
  }

  return createQueryRunner();
}
