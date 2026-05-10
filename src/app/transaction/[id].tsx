import { Button } from "@/components/Button";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { TransactionType } from "@/components/TransactionType";
import { useTransactionsDb } from "@/db/useTransactionsDb";
import { TransactionTypes } from "@/utils/TransactionTypes";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, View } from "react-native";

export default function Transaction() {
  const [amount, setAmount] = useState<number | null>(0);
  const [observation, setObservation] = useState("");
  const [type, setType] = useState(TransactionTypes.INPUT);
  const [isCreating, setIsCreating] = useState(false);

  const params = useLocalSearchParams<{ id: string }>();
  const transactionsDb = useTransactionsDb();

  async function handleCreate() {
    try {
      if (!amount || amount <= 0) {
        return Alert.alert("Atenção", "Preencha o valor");
      }

      setIsCreating(true);

      const now = new Date();
      const offset = now.getTimezoneOffset() * 60000;
      const localDate = new Date(now.getTime() - offset)
        .toISOString()
        .slice(0, 19)
        .replace("T", " ");

      await transactionsDb.create({
        target_id: Number(params.id),
        amount: type === TransactionTypes.OUTPUT ? amount * -1 : amount,
        observation,
        created_at: localDate,
      });

      Alert.alert("Sucesso", "Transação salva com sucesso!", [
        { text: "Ok", onPress: router.back },
      ]);
    } catch (error) {
      Alert.alert("Erro", "Não foi possível salvar a transação");
      setIsCreating(false);
    }
  }

  return (
    <View style={{ flex: 1, padding: 24 }}>
      <PageHeader
        title="Nova transação"
        subtitle="A cada valor guardado você fica mais próximo da sua meta. Se esforce para guardar e evitar retirar."
      />

      <View style={{ marginTop: 32, gap: 24 }}>
        <TransactionType selected={type} onChange={setType} />

        <CurrencyInput
          label="Valor (R$)"
          value={amount}
          onChangeValue={setAmount}
        />

        <Input
          label="Motivo"
          placeholder="Ex: Investir em CDB de 110% no banco XPTO"
          onChangeText={setObservation}
        />

        <Button
          title="Salvar"
          onPress={handleCreate}
          isProcessing={isCreating}
        />
      </View>
    </View>
  );
}
