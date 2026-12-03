// Cartelle per ordinare cose da fare e promemoria: "Casa", "Lavoro", "Università".
// Una cosa sta in una cartella sola, o in nessuna (folderId null).
export const FOLDER_NAME_MAX = 40;

function cleanName(name) {
  return String(name ?? "").trim().replace(/\s+/g, " ").slice(0, FOLDER_NAME_MAX);
}

function nameTaken(folders, name, exceptId = null) {
  const key = name.toLocaleLowerCase();
  return folders.some((folder) => folder.id !== exceptId && folder.name.toLocaleLowerCase() === key);
}

// Restituisce { folders, id }: id è null se il nome è vuoto o c'è già
export function addFolder(folders, name) {
  const clean = cleanName(name);
  if (!clean || nameTaken(folders, clean)) {
    return { folders, id: null };
  }
  const id = crypto.randomUUID();
  return { folders: [...folders, { id, name: clean }], id };
}

export function renameFolder(folders, folderId, name) {
  const clean = cleanName(name);
  if (!clean || nameTaken(folders, clean, folderId)) {
    return folders;
  }
  return folders.map((folder) => (folder.id === folderId ? { ...folder, name: clean } : folder));
}

export function deleteFolder(folders, folderId) {
  return folders.filter((folder) => folder.id !== folderId);
}

// Le cose di una cartella eliminata non spariscono: tornano "senza cartella"
export function unfile(items, folderId) {
  return items.map((item) => (item.folderId === folderId ? { ...item, folderId: null } : item));
}

export function moveToFolder(items, itemId, folderId) {
  return items.map((item) => (item.id === itemId ? { ...item, folderId: folderId || null } : item));
}

// filter: "all", "none" (senza cartella) o l'id di una cartella
export function inFolder(items, filter) {
  if (filter === "all") {
    return items;
  }
  const wanted = filter === "none" ? null : filter;
  return items.filter((item) => (item.folderId || null) === wanted);
}
