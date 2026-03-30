type UserState = {
  action: string
  data?: Record<string, string>
}

const userStates = new Map<number, UserState>()

export function getUserState(chatId: number): UserState | undefined {
  return userStates.get(chatId)
}

export function setUserState(chatId: number, state: UserState) {
  userStates.set(chatId, state)
}

export function clearUserState(chatId: number) {
  userStates.delete(chatId)
}
