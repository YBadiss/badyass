export default class Club {
  id: string
  name: string
  /** Short display name ("PSG", "Man City"), used in share texts. */
  shortName: string
  playerIds: string[]

  constructor(id: string, name: string, shortName: string, playerIds: string[]) {
    this.id = id
    this.name = name
    this.shortName = shortName
    this.playerIds = playerIds
  }

  get logoUrl() {
    return getClubLogoUrl(this.id)
  }
}

export function getClubLogoUrl(id: string) {
  return `https://tmssl.akamaized.net//images/wappen/head/${id}.png`
}
