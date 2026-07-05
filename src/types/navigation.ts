import { NavigatorScreenParams } from "@react-navigation/native";

export type BottomTabParamList = {
  Estante: undefined;
  Busca: undefined;
  Perfil: undefined;
};

export type RootStackParamList = {
  Login: undefined;
  MainTabs: NavigatorScreenParams<BottomTabParamList>;
};