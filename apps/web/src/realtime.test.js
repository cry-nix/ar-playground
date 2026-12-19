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
test('peer mesh queues ICE candidates until remote description arrives', async () => {
  const original = globalThis.RTCPeerConnection
  class FakePeerConnection {
    constructor() { this.remoteDescription = null; this.pending = []; this.connectionState = 'new' }
    async addIceCandidate(candidate) { this.pending.push(candidate) }
    async setRemoteDescription(description) { this.remoteDescription = description }
    async createAnswer() { return { type: 'answer', sdp: 'fake-answer' } }
    async setLocalDescription(description) { this.localDescription = description }
    close() { this.connectionState = 'closed' }
  }
  globalThis.RTCPeerConnection = FakePeerConnection
  try {
    const signals = []
    const mesh = new PeerMesh({ localId: 'a', signal: (peerId, signal) => signals.push({ peerId, signal }) })
    const candidate = { candidate: 'candidate:1' }
    await mesh.handleSignal('b', { type: 'candidate', candidate })
    assert.equal(mesh.peers.get('b').pendingCandidates.length, 1)
    await mesh.handleSignal('b', { type: 'offer', description: { type: 'offer', sdp: 'fake-offer' } })
    assert.equal(mesh.peers.get('b').pendingCandidates.length, 0)
    assert.deepEqual(mesh.peers.get('b').pc.pending, [candidate])
    assert.equal(signals[0].signal.type, 'answer')
    mesh.close()
  } finally {
    if (original === undefined) delete globalThis.RTCPeerConnection
    else globalThis.RTCPeerConnection = original
  }
})