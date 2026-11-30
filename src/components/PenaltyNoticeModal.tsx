import { BlurView } from 'expo-blur';
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { theme } from '../constants/theme';
import { acknowledgePenalty, listPenaltyNotices, PenaltyNotice } from '../services/penalties';
import { formatDate } from '../utils/calendar';
import { Button } from './Button';
import { FieldError } from './FieldError';
import { Icon } from './Icon';

const TYPE_LABEL: Record<PenaltyNotice['type'], string> = {
  warning: 'Advertência',
  suspension: 'Suspensão encerrada',
};

function endLabel(value: string | null): string | null {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? formatDate(date) : null;
}

// Aviso de penalidade por cima da Home, com o fundo fosco (#417). Busca os avisos sem ciência ao abrir e só fecha
// depois que a ciência de cada um é registrada no back-end. Sem aviso, não mostra nada.
export function PenaltyNoticeModal() {
  const [notices, setNotices] = useState<PenaltyNotice[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    // Falha ao buscar não trava o app: o aviso volta na próxima vez que a Home abrir
    listPenaltyNotices()
      .then((items) => {
        if (active) setNotices(items);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const notice = notices[0];
  const until = notice ? endLabel(notice.endsAt) : null;

  async function acknowledge() {
    if (!notice) return;
    setSaving(true);
    setError('');
    try {
      await acknowledgePenalty(notice.id);
      setNotices((current) => current.slice(1));
    } catch {
      setError('Não foi possível registrar sua ciência. Tente de novo.');
    } finally {
      setSaving(false);
    }
  }

  return (
    // onRequestClose vazio: o voltar do Android não fecha, o aviso só sai pela ciência
    <Modal animationType="fade" onRequestClose={() => undefined} transparent visible={Boolean(notice)}>
      <View style={styles.overlay}>
        <BlurView intensity={35} tint="dark" style={StyleSheet.absoluteFill} />
        <View style={styles.scrim} />
        {notice ? (
          <View accessibilityViewIsModal style={styles.card}>
            <View style={styles.iconCircle}>
              <Icon color={theme.colors.error} name="warning" size={theme.spacing.modalIcon} />
            </View>
            <Text accessibilityRole="header" style={styles.title}>
              {TYPE_LABEL[notice.type]}
            </Text>
            <Text style={styles.message}>
              {notice.type === 'warning'
                ? 'Sua conta recebeu uma advertência. Se o problema se repetir, a conta pode ser suspensa.'
                : 'Sua conta esteve suspensa e o acesso já foi liberado.'}
            </Text>
            <View style={styles.details}>
              <Text style={styles.label}>Motivo</Text>
              <Text style={styles.value}>{notice.reason}</Text>
              {notice.type === 'suspension' && until ? (
                <>
                  <Text style={styles.label}>Fim da suspensão</Text>
                  <Text style={styles.value}>{until}</Text>
                </>
              ) : null}
            </View>
            <FieldError message={error} />
            <View style={styles.buttonArea}>
              <Button loading={saving} onPress={acknowledge} title="Estou ciente" />
            </View>
          </View>
        ) : null}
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
    alignItems: 'center',
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.card,
    gap: theme.spacing.medium,
    maxWidth: 360,
    padding: theme.spacing.large,
    width: '100%',
  },
  iconCircle: {
    alignItems: 'center',
    backgroundColor: theme.colors.iconBackground,
    borderRadius: theme.radius.round,
    height: theme.spacing.modalIconCircle,
    justifyContent: 'center',
    width: theme.spacing.modalIconCircle,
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
  details: {
    alignSelf: 'stretch',
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.badge,
    gap: theme.spacing.tiny,
    padding: theme.spacing.medium,
  },
  label: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
  value: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.body,
  },
  buttonArea: {
    alignSelf: 'stretch',
  },
});
