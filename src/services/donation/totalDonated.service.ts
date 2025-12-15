import {
  collection,
  doc,
  Firestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  QuerySnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp
} from "firebase/firestore";
import { db } from "../../api/firebase/FirebaseConfig";
import { getTodayId } from "../../utils/date";

export const MAX_DAILY_LIMIT = 10000;

export class DailyLimitExceededError extends Error {
  constructor(message = `Günlük bağış limiti (${MAX_DAILY_LIMIT} adım) aşıldı.`) {
    super(message);
    this.name = "DailyLimitExceededError";
  }
}

export class DonationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DonationError";
  }
}

type DonationLog = {
    steps: number;
    beneficiaryId: string;
    createdAt: Timestamp;
};

export type UserDonation = {
    totalDonated: number;
    date: string;
    updatedAt: Timestamp;
};

export type TodayDonationData = {
    totalDonated: number;
    date: string;
    updatedAt: Date | null;
    dayId: string;
};

type DonateStepsParams = {
  userId: string;
  beneficiaryId: string;
  steps: number;
};


// --- Firestore İşlemleri ---

/**
 * Belirtilen kullanıcı için bugünün donation belgesini transaction içinde bulur
 * veya bugünkü ID'yi belirler.
 * @param tx Transaction objesi
 * @param userId Kullanıcı UID'si
 * @returns [Day ID, Mevcut Toplam Adım]
 */
async function getDayIdAndTotalInTransaction(
    tx: any, // Transaction tipini Firebase'den çekmek zor olabilir, any kullanıldı
    userId: string,
): Promise<{ dayId: string; currentTotal: number }> {
    const today = getTodayId();
    const userDonationsRef = collection(db as Firestore, "users", userId, "userDonations");

    // Son bağış dokümanını bul (limit 1)
    const donationsQuery = query(userDonationsRef, orderBy("updatedAt", "desc"), limit(1));
    const donationsSnap: QuerySnapshot<UserDonation> = await tx.get(donationsQuery);

    if (!donationsSnap.empty) {
        const lastDonationDoc = donationsSnap.docs[0];
        const lastDonationData = lastDonationDoc.data();
        
        // Firestore Timestamp'i kullanarak tarih karşılaştırması yap
        const lastDonationDateId = lastDonationData.updatedAt.toDate().toISOString().slice(0, 10);
        
        if (lastDonationDateId === today) {
            // Son bağış bugünse, mevcut dökümanı kullan
            return {
                dayId: lastDonationDoc.id,
                currentTotal: lastDonationData.totalDonated || 0,
            };
        }
    }

    // İlk bağış veya yeni günse
    return {
        dayId: today,
        currentTotal: 0,
    };
}


/**
 * Adım bağış işlemini transaction içinde güvenli bir şekilde gerçekleştirir.
 */
export async function donateSteps({
  userId,
  beneficiaryId,
  steps,
}: DonateStepsParams): Promise<void> {
  if (steps <= 0) {
    throw new DonationError("Adım sayısı pozitif olmalıdır.");
  }

  const beneficiaryRef = doc(db as Firestore, "beneficiary", beneficiaryId);

  try {
    await runTransaction(db as Firestore, async (tx) => {
        
      // 1. Beneficiary Kontrolü
      const beneficiarySnap = await tx.get(beneficiaryRef);
      if (!beneficiarySnap.exists()) {
        throw new DonationError("Bağış yapılacak kişi bulunamadı.");
      }

      // 2. Günlük Toplam Kontrolü
      const { dayId, currentTotal } = await getDayIdAndTotalInTransaction(tx, userId);

      const newTotal = currentTotal + steps;

      if (newTotal > MAX_DAILY_LIMIT) {
        throw new DailyLimitExceededError(); // Transaction'ı geri alır
      }

      // 3. Yazma İşlemleri
      const dayRef = doc(db as Firestore, "users", userId, "userDonations", dayId);
      const logRef = doc(collection(dayRef, "logs"));

      // A) User Donation (Merge kullanılır)
      tx.set(
        dayRef,
        {
          totalDonated: newTotal,
          date: dayId,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // B) Beneficiary (Artırma)
      tx.update(beneficiaryRef, {
        steps: increment(steps),
      });

      // C) Log (Yeni kayıt)
      tx.set(logRef, {
        steps: steps,
        beneficiaryId: beneficiaryId,
        createdAt: serverTimestamp(),
      } as DonationLog); // Tip cast edildi
    });

  } catch (error) {
    // DailyLimitExceededError yeniden fırlatılır
    if (error instanceof DailyLimitExceededError) {
        throw error;
    }
    // Diğer tüm hatalar için genel hata fırlatılır
    console.error("Donation işleminde bilinmeyen hata:", error);
    throw new DonationError("Bağış işlemi sırasında bir hata oluştu.");
  }
}

/**
 * Oturum açmış kullanıcının bugüne ait userDonations belgesini gerçek zamanlı dinler.
 */
export const subscribeToTodayDonation = (
  userId: string,
  callback: (data: TodayDonationData | null) => void
) => {
  const todayId = getTodayId();
  const dayRef = doc(db as Firestore, "users", userId, "userDonations", todayId);

  const unsubscribe = onSnapshot(dayRef, (docSnap) => {
    if (docSnap.exists()) {
      const data = docSnap.data() as UserDonation;
      const donationData: TodayDonationData = {
        totalDonated: data.totalDonated || 0,
        date: data.date,
        // Timestamp'i Date objesine çevirme
        updatedAt: data.updatedAt ? data.updatedAt.toDate() : null,
        dayId: docSnap.id,
      };
      callback(donationData);
    } else {
      // Döküman yoksa (Bugün ilk bağış yapılacaksa)
      callback({
        totalDonated: 0,
        date: todayId,
        updatedAt: null,
        dayId: todayId,
      });
    }
  }, (error) => {
    console.error("Bugünün bağış verisini çekerken hata (Kuralı Kontrol Et!):", error);
    callback(null);
  });

  return unsubscribe;
};