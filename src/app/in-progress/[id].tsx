import { Button } from "@/components/Button";
import { List } from "@/components/List";
import { Loading } from "@/components/Loading";
import { PageHeader } from "@/components/PageHeader";
import { Progress } from "@/components/Progress";
import { Transaction, TransactionProps } from "@/components/Transaction";
import { useTargetDb } from "@/db/useTargetDb";
import { useTransactionsDb } from "@/db/useTransactionsDb";
import { numberToCurrency } from "@/utils/numberToCurrency";
import { TransactionTypes } from "@/utils/TransactionTypes";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Alert, StatusBar, View } from "react-native";

dayjs.extend(utc);
dayjs.extend(timezone);

export default function InProgress() {
  const [transactions, setTransactions] = useState<TransactionProps[]>([]);
  const [isFetching, setIsFetching] = useState(true);
  const [details, setDetails] = useState({
    name: "",
    current: "R$ 0,00",
    target: "R$ 0,00",
    percentage: 0,
  });

  const params = useLocalSearchParams<{ id: string }>();

  const targetDb = useTargetDb();
  const transactionsDb = useTransactionsDb();

  async function fetchTargetDetails() {
    try {
      const res = await targetDb.show(Number(params.id));

      if (!res) {
        Alert.alert("Erro", "Meta não encontrada");
        return;
      }

      setDetails({
        name: res.name,
        current: numberToCurrency(res.current),
        target: numberToCurrency(res.amount),
        percentage: res.percentage,
      });
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar os detalhes da meta");
      console.log(error);
    }
  }

  async function fetchData() {
    const fetchTargetDetailsPromise = fetchTargetDetails();
    const fetchTransactionsPromise = fetchTransactions();

    await Promise.all([fetchTargetDetailsPromise, fetchTransactionsPromise]);
    setIsFetching(false);
  }

  async function fetchTransactions() {
    try {
      const res = await transactionsDb.listByTargetId(Number(params.id));
      setTransactions(
        res.map((item) => ({
          id: String(item.id),
          value: numberToCurrency(item.amount),
          date: dayjs(item.created_at).format("DD/MM/YYYY [às] HH:mm"),
          description: item.observation,
          type:
            item.amount < 0 ? TransactionTypes.OUTPUT : TransactionTypes.INPUT,
        })),
      );
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar as transações");
      console.log(error);
    }
  }

  function handleTransactionRemove(id: string) {
    Alert.alert("Remover", "Deseja realmente remover", [
      { text: "Não", style: "cancel" },
      { text: "Sim", onPress: () => transactionRemove(id) },
    ]);
  }

  async function transactionRemove(id: string) {
    try {
      await transactionsDb.remove(Number(id));
      fetchData();
      Alert.alert("Transação", "Transação removido com sucesso");
    } catch (error) {
      Alert.alert("Erro", "Não foi possível remover a transação");
      console.log(error);
    }
  }

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, []),
  );

  if (isFetching) {
    return <Loading />;
  }

  return (
    <View style={{ flex: 1, padding: 24, gap: 32 }}>
      <StatusBar barStyle="dark-content" />
      <PageHeader
        title={details.name}
        rightButton={{
          icon: "edit",
          onPress: () => {
            router.navigate(`/target?id=${params.id}`);
          },
        }}
      />

      <Progress data={details} />

      <List
        title="Transações"
        data={transactions}
        renderItem={({ item }) => (
          <Transaction
            data={item}
            onRemove={() => {
              handleTransactionRemove(item.id);
            }}
          />
        )}
        emptyMessage="Nenhuma transação. Toque em uma nova transação para guardar seu primeiro dinheiro aqui"
      />

      <Button
        title="Nova transação"
        onPress={() => router.navigate(`/transaction/${params.id}`)}
      />
    </View>
  );
}
