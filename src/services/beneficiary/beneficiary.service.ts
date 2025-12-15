import { FirestoreService as FS } from "../../api/firebase/firestore";
import { Beneficiary } from "../../types/beneficiary";

const COLLECTION = "beneficiary";

export const BeneficiaryService = {
  async getAll(): Promise<Beneficiary[]> {
    const snapshot = await FS.getDocs(FS.collection(COLLECTION));

    return snapshot.docs.map(doc => ({
      id: doc.id,
      ...(doc.data() as Omit<Beneficiary, "id">),
    }));
  },

  listenAll(callback: (data: Beneficiary[]) => void) {
    return FS.onSnapshot(FS.collection(COLLECTION), (snapshot) => {
      const list: Beneficiary[] = snapshot.docs.map(doc => ({
        id: doc.id,
        ...(doc.data() as Omit<Beneficiary, "id">),
      }));

      callback(list);
    });
  },
};
