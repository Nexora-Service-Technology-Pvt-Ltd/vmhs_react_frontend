// Save and read data from the browser (so data stays after refresh)

// Read a value from localStorage. Returns defaultValue if the key is missing or the data is broken.
export function loadFromStorage(key, defaultValue) {
  try {
    const savedText = localStorage.getItem(key);
    if (savedText !== null) {
      return JSON.parse(savedText);
    }
    return defaultValue;
  } catch (error) {
    return defaultValue;
  }
}

// Write a value to localStorage as JSON.
export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // ignore errors (private mode, storage full)
  }
}
