import React, { useState } from 'react';
import { Modal, View, Text, StyleSheet, Pressable } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';

interface BarcodeScannerModalProps {
  visible: boolean;
  onClose: () => void;
  onScanned: (isbn: string) => void;
}

export function BarcodeScannerModal({ visible, onClose, onScanned }: BarcodeScannerModalProps) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const { colors } = useTheme();
  const styles = getStyles(colors);

  if (!visible) return null;

  // Se ainda não tivermos as permissões da câmera
  if (!permission) {
    return <View />;
  }

  if (!permission.granted) {
    return (
      <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color={colors.textSecondary} style={{ marginBottom: 16 }} />
          <Text style={styles.permissionText}>Precisamos de acesso à câmera para escanear o código de barras do livro.</Text>
          <Pressable style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Conceder Permissão</Text>
          </Pressable>
          <Pressable style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Cancelar</Text>
          </Pressable>
        </View>
      </Modal>
    );
  }

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true); // Evita ler o mesmo código 10 vezes por segundo
    onScanned(data);
    
    // Reseta o scanner depois de fechar
    setTimeout(() => setScanned(false), 1000); 
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <CameraView
          style={StyleSheet.absoluteFill}
          barcodeScannerSettings={{
            barcodeTypes: ["ean13", "ean8"], // ean13 é o padrão mundial para livros (ISBN)
          }}
          onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
        />
        <View style={styles.overlay}>
          <View style={styles.header}>
            <Pressable onPress={onClose} style={styles.closeIcon}>
              <Ionicons name="close" size={28} color="#FFF" />
            </Pressable>
          </View>
          <View style={styles.scannerArea}>
            <View style={styles.scannerFrame} />
            <Text style={styles.instructionText}>Aponte a câmera para o código de barras na contracapa do livro</Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const getStyles = (colors: any) => StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  permissionContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background, padding: 32 },
  permissionText: { fontSize: 16, color: colors.textPrimary, textAlign: 'center', marginBottom: 24, lineHeight: 24 },
  permissionButton: { backgroundColor: colors.primary, paddingVertical: 16, paddingHorizontal: 24, borderRadius: 12, width: '100%', alignItems: 'center' },
  permissionButtonText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
  closeButton: { paddingVertical: 16, width: '100%', alignItems: 'center', marginTop: 8 },
  closeButtonText: { color: colors.textSecondary, fontWeight: '600', fontSize: 16 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  header: { paddingTop: 60, paddingHorizontal: 24, alignItems: 'flex-end' },
  closeIcon: { padding: 8, backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: 20 },
  scannerArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  scannerFrame: { width: 280, height: 150, borderWidth: 2, borderColor: colors.primary, borderRadius: 12, backgroundColor: 'transparent' },
  instructionText: { color: '#FFF', fontSize: 14, fontWeight: '600', marginTop: 24, textAlign: 'center', width: 250 },
});