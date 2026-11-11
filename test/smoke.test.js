const { test } = require('node:test')
const assert = require('node:assert/strict')
const path = require('node:path')
const { spawnSync } = require('node:child_process')

const root = path.join(__dirname, '..')

function loadConstants(env) {
  const modulePath = require.resolve(path.join(root, 'constants'))
  const saved = { ...process.env }
  for (const key of [
    'PG_CONNECTION_STRING',
    'DB_JORE_SCHEMA',
    'SERVICE_PATH_PREFIX',
    'PORT',
  ]) {
    delete process.env[key]
  }
  Object.assign(process.env, env)
  delete require.cache[modulePath]
  try {
    return require(modulePath)
  } finally {
    process.env = saved
    delete require.cache[modulePath]
  }
}

test('constants have defaults', () => {
  const c = loadConstants({})
  assert.equal(c.PG_CONNECTION_STRING, undefined)
  assert.equal(c.DB_JORE_SCHEMA, 'jore')
  assert.equal(c.SERVICE_PATH_PREFIX, '')
  assert.equal(c.PORT, 5000)
})

test('constants read env and strip trailing slash from SERVICE_PATH_PREFIX', () => {
  const c = loadConstants({
    DB_JORE_SCHEMA: 'jore_new',
    SERVICE_PATH_PREFIX: '/jore/',
    PORT: '8080',
  })
  assert.equal(c.DB_JORE_SCHEMA, 'jore_new')
  assert.equal(c.SERVICE_PATH_PREFIX, '/jore')
  assert.equal(c.PORT, '8080')
})

test('PgNumericToFloatPlugin maps NUMERIC (oid 1700) to GraphQLFloat', () => {
  const plugin = require(path.join(root, 'PgNumericToFloatPlugin'))
  const GraphQLFloat = Symbol('GraphQLFloat')
  const registered = {}
  const hooks = {}
  plugin({ hook: (name, fn) => (hooks[name] = fn) })
  assert.equal(typeof hooks.build, 'function')
  const build = {
    graphql: { GraphQLFloat },
    pgRegisterGqlTypeByTypeId: (oid, fn) => (registered[oid] = fn),
  }
  assert.equal(hooks.build(build), build)
  assert.equal(registered['1700'](), GraphQLFloat)
})

test('server refuses to start without PG_CONNECTION_STRING', () => {
  const env = { ...process.env }
  delete env.PG_CONNECTION_STRING
  const result = spawnSync(process.execPath, [path.join(root, 'index.js')], {
    env,
    encoding: 'utf8',
    timeout: 10000,
  })
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /Missing required env PG_CONNECTION_STRING/)
})
