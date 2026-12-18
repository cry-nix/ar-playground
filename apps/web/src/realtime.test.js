import test from 'node:test'
import assert from 'node:assert/strict'
import { PeerMesh } from './realtime.js'

test('peer mesh does not create a peer for its own client id', () => {
  const mesh = new PeerMesh({ localId: 'a' })
  assert.equal(mesh.createPeer('a', true), null)
  assert.equal(mesh.peers.size, 0)
  mesh.close()
})

test('peer mesh safely ignores missing signal payloads', async () => {
  const mesh = new PeerMesh({ localId: 'a' })
  await mesh.handleSignal('b', null)
  await mesh.handleSignal('b', {})
  assert.equal(mesh.peers.size, 0)
})