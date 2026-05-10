import { useCallback, useState } from "react";
import { Button } from "@/components/Button";
import { HomeHeader, HomeHeaderProps } from "@/components/HomeHeader";
import { List } from "@/components/List";
import { Target, TargetProps } from "@/components/Target";
import { useTargetDb } from "@/db/useTargetDb";
import { router, useFocusEffect } from "expo-router";
import { Alert, StatusBar, View } from "react-native";
import { Loading } from "@/components/Loading";
import { numberToCurrency } from "@/utils/numberToCurrency";
import { useTransactionsDb } from "@/db/useTransactionsDb";

export default function Index() {
  const [summary, setSummary] = useState<HomeHeaderProps>();
  const [isFetching, setIsFetching] = useState(true);
  const [targets, setTargets] = useState<TargetProps[]>([]);

  const targetDb = useTargetDb();
  const transactionsDb = useTransactionsDb();

  async function fetchTargets(): Promise<TargetProps[]> {
    try {
      const res = await targetDb.listBySavedValue();
      console.log(res);

      return res.map((item) => ({
        id: String(item.id),
        name: item.name,
        current: numberToCurrency(item.current),
        percentage: item.percentage.toFixed(0) + "%",
        target: numberToCurrency(item.amount),
      }));
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar as metas");
      console.log(error);
      return [];
    }
  }

  async function fetchSummary(): Promise<HomeHeaderProps | undefined> {
    try {
      const res = await transactionsDb.summary();

      if (!res) {
        return undefined;
      }

      return {
        total: numberToCurrency(res.input + res.output),
        input: {
          label: "Entradas",
          value: numberToCurrency(res.input),
        },
        output: {
          label: "Saídas",
          value: numberToCurrency(res.output),
        },
      };
    } catch (error) {
      Alert.alert("Erro", "Não foi possível carregar o resumo.");
      console.log(error);
      return undefined;
    }
  }

  async function fetchData() {
    const targetDataPromise = fetchTargets();
    const dataSummaryPromise = fetchSummary();

    const [targetData, dataSummary] = await Promise.all([
      targetDataPromise,
      dataSummaryPromise,
    ]);

    setTargets(targetData);
    setSummary(dataSummary);

    setIsFetching(false);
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
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />
      <HomeHeader
        data={
          summary || {
            total: "R$ 0,00",
            input: { label: "Entradas", value: "R$ 0,00" },
            output: { label: "Saídas", value: "R$ 0,00" },
          }
        }
      />

      <List
        title="Metas"
        data={targets}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Target
            data={item}
            onPress={() => router.navigate(`/in-progress/${item.id}`)}
          />
        )}
        emptyMessage="Nenhuma meta. Toque em nova meta para criar."
        containerStyle={{ paddingHorizontal: 24 }}
      />

      <View style={{ padding: 24, paddingBottom: 32 }}>
        <Button title="Nova meta" onPress={() => router.navigate("/target")} />
      </View>
    </View>
  );
}
