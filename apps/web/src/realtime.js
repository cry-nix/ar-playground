export class PeerMesh {
  constructor({ localId, signal, onData, onStatus = () => {} } = {}) {
    this.localId = localId || null
    this.signal = signal || (() => {})
    this.onData = onData || (() => {})
    this.onStatus = onStatus
    this.peers = new Map()
  }

  setLocalId(id) {
    this.localId = id
  }

  createPeer(peerId, initiator = false) {
    if (!peerId || peerId === this.localId) return null
    const existing = this.peers.get(peerId)
    if (existing) return existing
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
    const entry = { pc, channel: null }
    this.peers.set(peerId, entry)
    pc.onicecandidate = event => {
      if (event.candidate) this.signal(peerId, { type: 'candidate', candidate: event.candidate })
    }
    pc.onconnectionstatechange = () => this.onStatus(peerId, pc.connectionState)
    pc.ondatachannel = event => this.attachChannel(peerId, entry, event.channel)
    if (initiator) this.attachChannel(peerId, entry, pc.createDataChannel('ar-playground'))
    return entry
  }

  attachChannel(peerId, entry, channel) {
    entry.channel = channel
    channel.onopen = () => this.onStatus(peerId, 'connected')
    channel.onmessage = event => {
      try { this.onData(JSON.parse(event.data), peerId) } catch {}
    }
    channel.onclose = () => this.onStatus(peerId, 'disconnected')
  }

  async negotiate(peerId) {
    const entry = this.createPeer(peerId, true)
    if (!entry) return
    const offer = await entry.pc.createOffer()
    await entry.pc.setLocalDescription(offer)
    this.signal(peerId, { type: 'offer', description: entry.pc.localDescription })
  }

  async handleSignal(peerId, signal) {
    if (!signal?.type) return
    const entry = this.createPeer(peerId, signal.type === 'offer' ? false : false)
    if (!entry) return
    if (signal.type === 'offer') {
      await entry.pc.setRemoteDescription(signal.description)
      const answer = await entry.pc.createAnswer()
      await entry.pc.setLocalDescription(answer)
      this.signal(peerId, { type: 'answer', description: entry.pc.localDescription })
    } else if (signal.type === 'answer') {
      await entry.pc.setRemoteDescription(signal.description)
    } else if (signal.type === 'candidate' && signal.candidate) {
      try { await entry.pc.addIceCandidate(signal.candidate) } catch {}
    }
  }

  sync(players) {
    if (!this.localId) return
    for (const player of players) {
      if (player.id && player.id !== this.localId && player.id > this.localId && !this.peers.has(player.id)) this.negotiate(player.id).catch(() => {})
    }
  }

  send(payload) {
    const data = JSON.stringify(payload)
    for (const { channel } of this.peers.values()) {
      if (channel?.readyState === 'open') channel.send(data)
    }
  }

  close() {
    for (const { pc } of this.peers.values()) pc.close()
    this.peers.clear()
  }
}