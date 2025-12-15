import { useEffect, useState } from "react";
import { BeneficiaryService } from "../services/beneficiary/beneficiary.service";
import { Beneficiary } from "../types/beneficiary";

export const useBeneficiaries = () => {
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = BeneficiaryService.listenAll((list) => {
      setBeneficiaries(list);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return { beneficiaries, loading };
};
