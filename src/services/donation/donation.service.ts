import {
  collection,
  doc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp
} from "firebase/firestore";
import { db } from "../../api/firebase/FirebaseConfig";

type DonateStepsParams = {
  userId: string;
  beneficiaryId: string;
  steps: number;
};

const MAX_DAILY_LIMIT = 10000;

export class DailyLimitExceededError extends Error {
  constructor(message = `Günlük bağış limiti (${MAX_DAILY_LIMIT} adım) aşıldı.`) {
    super(message);
    this.name = "DailyLimitExceededError";
  }
}

export async function donateSteps({
  userId,
  beneficiaryId,
  steps,
}: DonateStepsParams): Promise<void> {
  if (steps <= 0) {
    throw new Error("Adım sayısı pozitif olmalıdır.");
  }

  const today = new Date().toISOString().slice(0, 10); // "2025-11-21"
  
  // Son bağış dokümanını bul
  const userDonationsRef = collection(db, "users", userId, "userDonations");
  const donationsSnap = await getDocs(
    query(userDonationsRef, orderBy("updatedAt", "desc"), limit(1))
  );

  let dayId: string;
  let currentTotal: number = 0;

  if (!donationsSnap.empty) {
    const lastDonation = donationsSnap.docs[0];
    const lastDonationDate = lastDonation.data().updatedAt.toDate().toISOString().slice(0, 10);
    
    // Son bağış bugün mü?
    if (lastDonationDate === today) {
      dayId = lastDonation.id; // Aynı gün dokümanını kullan
      currentTotal = lastDonation.data().totalDonated || 0;
    } else {
      dayId = today; // Yeni gün dokümanı oluştur
      currentTotal = 0;
    }
  } else {
    dayId = today; // İlk bağış
    currentTotal = 0;
  }

  const newTotal = currentTotal + steps;

  // Günlük limit kontrolü
  if (newTotal > 10000) {
    throw new DailyLimitExceededError();
  }

  const dayRef = doc(db, "users", userId, "userDonations", dayId);
  const logsCol = collection(dayRef, "logs");
  const logRef = doc(logsCol);
  const beneficiaryRef = doc(db, "beneficiary", beneficiaryId);

  await runTransaction(db, async (tx) => {
    // Beneficiary kontrolü
    const beneficiarySnap = await tx.get(beneficiaryRef);
    if (!beneficiarySnap.exists()) {
      throw new Error("Bağış yapılacak kişi bulunamadı.");
    }

    // Yazma işlemleri
    tx.set(
      dayRef,
      {
        totalDonated: newTotal,
        date: dayId,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    tx.update(beneficiaryRef, {
      steps: increment(steps),
    });

    tx.set(logRef, {
      steps: steps,
      beneficiaryId: beneficiaryId,
      createdAt: serverTimestamp(),
    });
  });
}