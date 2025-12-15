export type Beneficiary = {
  id: string;
  name: string;
  surname: string;
  address: string;
  bio: string;
  steps: number;
};

export type RootStackParamList = {
  BeneficiaryList: undefined;
  Beneficiary: { beneficiary: Beneficiary };
  '[id]': { id: string };
};
