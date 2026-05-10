import { Button } from "@/components/Button";
import { CurrencyInput } from "@/components/CurrencyInput";
import { Input } from "@/components/Input";
import { PageHeader } from "@/components/PageHeader";
import { useTargetDb } from "@/db/useTargetDb";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";

import { Alert, StatusBar, View } from "react-native";

export default function Target() {
  const [isProcessing, setIsProcessing] = useState(false);
  const [name, setName] = useState("");
  const [amount, setAmount] = useState(0);

  const params = useLocalSearchParams<{ id?: string }>();
  const targetDb = useTargetDb();

  function handleSave() {
    if (!name.trim() || amount <= 0) {
      return Alert.alert("Atenção", "Preencha nome e valor");
    }

    setIsProcessing(true);

    if (params.id) {
      update();
    } else {
      create();
    }
  }

  async function update() {
    try {
      await targetDb.update({ id: Number(params.id), name, amount });
      Alert.alert("Sucesso!", "Meta atualizada com sucesso", [
        {
          text: "Ok",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("Erro", "Não foi possível criar a meta");
      console.log(error);
      setIsProcessing(false);
    }
  }

  async function create() {
    try {
      await targetDb.create({ name, amount });

      Alert.alert("Nova Meta", "Meta criada com sucesso", [
        {
          text: "Ok",
          onPress: () => router.back(),
        },
      ]);
    } catch (error) {
      Alert.alert("Erro", "Não foi possível criar a meta");
      console.log(error);
      setIsProcessing(false);
    }
  }

  async function fetchDetails(id: number) {
    try {
      const res = await targetDb.show(id);
      if (!res) return;
      setName(res.name);
      setAmount(res.amount);
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar os detalhes da meta");
    }
  }

  function handleRemove() {
    if (!params.id) return;

    Alert.alert("Remover", "Deseja realmente remover?", [
      { text: "Não", style: "cancel" },
      { text: "Sim", onPress: remove },
    ]);
  }

  async function remove() {
    try {
      setIsProcessing(true);
      await targetDb.remove(Number(params.id));
      Alert.alert("Meta", "Meta removida com sucesso", [
        { text: "Ok", onPress: () => router.replace("/") },
      ]);
    } catch (error) {
      Alert.alert("Erro", "Não foi possível remover a meta");
      console.log(error);
    }
  }

  useEffect(() => {
    if (params.id) fetchDetails(Number(params.id));
  }, [params.id]);

  return (
    <View style={{ flex: 1, padding: 24 }}>
      <StatusBar barStyle="dark-content" />
      <PageHeader
        title="Meta"
        subtitle="Economize para alcançar sua meta financeira"
        rightButton={
          params.id ? { icon: "delete", onPress: handleRemove } : undefined
        }
      />

      <View style={{ marginTop: 32, gap: 24 }}>
        <Input
          label="Nome da meta"
          placeholder="Ex: Viagem para praia, Apple Watch"
          onChangeText={setName}
          value={name}
        />

        <CurrencyInput
          label="Valor alvo (R$)"
          value={amount}
          onChangeValue={(value) =>
            setAmount(
              value === null
                ? 0
                : typeof value === "string"
                  ? parseFloat(value)
                  : value,
            )
          }
        />

        <Button
          title="Salvar"
          onPress={handleSave}
          isProcessing={isProcessing}
        />
      </View>
    </View>
  );
}
