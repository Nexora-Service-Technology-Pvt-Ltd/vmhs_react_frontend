// Save and read data from the browser (so data stays after refresh)

export function loadData(key, defaultValue) {
  try {
    const text = localStorage.getItem(key);
    if (text !== null) {
      return JSON.parse(text);
    }
    return defaultValue;
  } catch (error) {
    return defaultValue;
  }
}

export function saveData(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // ignore errors (private mode, storage full)
  }
}
