const { DatabaseSync } = require('node:sqlite');
const { connectTurso } = require('./turso');

function statement(query) {
  return typeof query === 'string' ? [query, []] : [query.sql, query.args];
}

function openDatabase({ url, token, filename }) {
  if (url) {
    const turso = connectTurso(url, token);
    return {
      async execute(query) {
        const [result] = await turso.execute([statement(query)]);
        return result;
      },
      batch(queries) {
        return turso.transaction(execute => execute(queries.map(statement)));
      },
    };
  }

  const sqlite = new DatabaseSync(filename, { timeout: 5000 });
  function execute(query) {
    const [sql, args] = statement(query);
    return { rows: sqlite.prepare(sql).all(...args) };
  }

  return {
    execute,
    batch(queries) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = queries.map(execute);
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    },
  };
}

module.exports = { openDatabase };
