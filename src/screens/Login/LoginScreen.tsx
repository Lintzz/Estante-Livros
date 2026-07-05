import { View, Text, StyleSheet, Image, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useGoogleAuth } from "../../hooks/useGoogleAuth";
import { useTheme } from "../../context/ThemeContext";

export function LoginScreen() {
  const { signIn } = useGoogleAuth();
  const { colors } = useTheme();
  const styles = getStyles(colors);

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Image 
          source={require('../../../assets/icon.png')} 
          style={styles.logo} 
          resizeMode="contain"
        />
        <Text style={styles.title}>TahBooks</Text>
      </View>

      <Pressable 
        style={styles.loginButton} 
        onPress={() => signIn().catch((err) => console.error("Erro no login:", err))}
      >
        <Ionicons name="logo-google" size={24} color="#FFF" />
        <Text style={styles.loginButtonText}>Entrar com Google</Text>
      </Pressable>
    </View>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: colors.background,
    padding: 32,
    justifyContent: "space-between", 
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logo: { 
    width: 140, 
    height: 140, 
    borderRadius: 32,
    marginBottom: 24 
  },
  title: { 
    fontSize: 28, 
    fontWeight: "800", 
    color: colors.textPrimary,
    marginBottom: 8,
    textAlign: 'center'
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20
  },
  loginButton: {
    flexDirection: 'row',
    backgroundColor: colors.primary,
    paddingVertical: 16,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  loginButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700'
  }
});