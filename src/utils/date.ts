// src/utils/date.ts

/**
 * Bugünün tarihini YYYY-MM-DD formatında UTC zaman diliminde hesaplar.
 * NOT: Firestore Güvenlik Kuralları UTC kullandığı için, istemci tarafındaki
 * okuma/yazma işlemlerinin de tutarlı olması kritik öneme sahiptir.
 * @returns {string} Örneğin "2025-11-21".
 */
export const getTodayId = (): string => {
  const now = new Date();
  
  // UTC metotlarını kullanarak YYYY-MM-DD formatını oluşturma
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  
  return `${year}-${month}-${day}`;
};