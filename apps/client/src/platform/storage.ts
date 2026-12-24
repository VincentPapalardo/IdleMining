/** Stockage local de l'appareil. Asynchrone, comme celui de Capacitor qui servira sur mobile. */
export type Storage = {
  read(key: string): Promise<string | null>
  write(key: string, value: string): Promise<void>
}

/**
 * `localStorage` écrit avant de rendre la main : la sauvegarde aboutit même quand la page se ferme,
 * ce qu'IndexedDB ne garantit pas.
 */
export const webStorage: Storage = {
  read: async (key) => localStorage.getItem(key),
  write: async (key, value) => localStorage.setItem(key, value),
}
