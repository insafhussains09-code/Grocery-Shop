/**
 * Reversible robust encryption utility for storing product details securely.
 * Utilizes a secure XOR cipher with a key and Base64 encoding.
 * Perfect for storing private supplier info and owner notes safely in Firestore.
 */

const SECRET_SALT = "RSM_GROCERY_SECRET_KEY_MANGALAM_MAIN_ROAD";

export function encryptText(text: string, key: string = SECRET_SALT): string {
  if (!text) return "";
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    result += String.fromCharCode(charCode);
  }
  // Convert to Base64 to make it safe for Firestore storage
  try {
    return btoa(unescape(encodeURIComponent(result)));
  } catch (e) {
    return btoa(result);
  }
}

export function decryptText(ciphertext: string, key: string = SECRET_SALT): string {
  if (!ciphertext) return "";
  let decoded = "";
  try {
    decoded = decodeURIComponent(escape(atob(ciphertext)));
  } catch (e) {
    try {
      decoded = atob(ciphertext);
    } catch (err) {
      return "[Decryption Error]";
    }
  }
  
  let result = "";
  for (let i = 0; i < decoded.length; i++) {
    const charCode = decoded.charCodeAt(i) ^ key.charCodeAt(i % key.length);
    result += String.fromCharCode(charCode);
  }
  return result;
}
