// Which piece's part is being chosen (D-521): the canvas's tools start it; what chooses it is a part (Parts.tsx).
import { create } from 'zustand'

export const useParting = create<{ piece: string | null }>(() => ({ piece: null }))
export const startParting = (piece: string) => useParting.setState({ piece })
export const stopParting = () => useParting.setState({ piece: null })
