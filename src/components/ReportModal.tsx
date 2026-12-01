import { useState } from 'react';
import { Modal, ScrollView, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import {
  createReport,
  REPORT_DETAILS_MAX,
  REPORT_REASONS,
  ReportReason,
  ReportTarget,
  reportErrorMessage,
} from '../services/reports';
import { Button } from './Button';
import { FieldError } from './FieldError';
import { FormField } from './FormField';
import { OptionCard } from './OptionCard';
import { OutlineButton } from './OutlineButton';

type ReportModalProps = {
  visible: boolean;
  // O que está sendo denunciado: usuário, mensagem ou avaliação
  target: ReportTarget | null;
  onClose: () => void;
};

// Denúncia com motivo da lista e detalhe opcional (#417). A confirmação não mostra nada do denunciado.
export function ReportModal({ visible, target, onClose }: ReportModalProps) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [errors, setErrors] = useState<{ reason?: string; details?: string; server?: string }>({});
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  function close() {
    setReason(null);
    setDetails('');
    setErrors({});
    setSent(false);
    onClose();
  }

  async function send() {
    const found: typeof errors = {};
    if (!reason) found.reason = 'Escolha um motivo.';
    if (details.trim().length > REPORT_DETAILS_MAX) found.details = `Use no máximo ${REPORT_DETAILS_MAX} caracteres.`;
    setErrors(found);
    if (!reason || !target || Object.keys(found).length > 0) return;
    setSending(true);
    try {
      await createReport(target, reason, details);
      setSent(true);
    } catch (error) {
      setErrors({ server: reportErrorMessage(error) });
    } finally {
      setSending(false);
    }
  }

  return (
    <Modal animationType="fade" onRequestClose={close} transparent visible={visible}>
      <View style={styles.overlay}>
        <View style={styles.scrim} />
        <View accessibilityViewIsModal style={styles.card}>
          {sent ? (
            <>
              <Text accessibilityRole="header" style={styles.title}>
                Denúncia enviada
              </Text>
              <Text accessibilityRole="alert" style={styles.message}>
                Obrigado por avisar. A equipe Hospetse vai analisar a denúncia. A outra pessoa não fica sabendo quem denunciou.
              </Text>
              <Button onPress={close} title="Fechar" />
            </>
          ) : (
            <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
              <Text accessibilityRole="header" style={styles.title}>
                Denunciar
              </Text>
              <Text style={styles.message}>Qual é o motivo?</Text>
              <View accessibilityRole="radiogroup" style={styles.reasons}>
                {REPORT_REASONS.map((item) => (
                  <OptionCard
                    key={item.value}
                    label={item.label}
                    onPress={() => {
                      setReason(item.value);
                      setErrors((current) => ({ ...current, reason: undefined }));
                    }}
                    selected={reason === item.value}
                  />
                ))}
              </View>
              <FieldError message={errors.reason} />
              <FormField
                error={errors.details}
                label="Detalhes"
                labelHint="(Opcional)"
                multiline
                onChangeText={(value) => {
                  setDetails(value);
                  setErrors((current) => ({ ...current, details: undefined }));
                }}
                placeholder="Conte o que aconteceu"
                style={styles.multilineInput}
                value={details}
              />
              <FieldError message={errors.server} />
              <Button loading={sending} onPress={send} title="Enviar denúncia" />
              <OutlineButton onPress={close} title="Cancelar" />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    padding: theme.spacing.page,
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.colors.overlay,
  },
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.card,
    gap: theme.spacing.medium,
    maxHeight: '90%',
    maxWidth: 360,
    padding: theme.spacing.large,
    width: '100%',
  },
  form: {
    gap: theme.spacing.medium,
  },
  title: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.modalTitle,
    textAlign: 'center',
  },
  message: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    textAlign: 'center',
  },
  reasons: {
    gap: theme.spacing.small,
  },
  multilineInput: {
    minHeight: theme.spacing.textAreaHeight,
    paddingVertical: theme.spacing.small,
    textAlignVertical: 'top',
  },
});
