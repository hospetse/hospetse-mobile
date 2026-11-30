import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../constants/theme';
import { HostStay } from '../services/hostReservations';
import { formatDate, fromIsoDate } from '../utils/calendar';
import { formatCurrency } from '../utils/money';
import { Button } from './Button';
import { Icon } from './Icon';
import { OutlineButton } from './OutlineButton';

type HostStayCardProps = {
  stay: HostStay;
  checkingOut: boolean;
  onCheckOut: () => void;
  onRoutine: () => void;
};

const SPECIES: Record<string, string> = { cat: 'Gato', dog: 'Cachorro' };
const SIZES: Record<string, string> = { small: 'Pequeno', medium: 'Médio', large: 'Grande' };

function dateLabel(value: string | null): string {
  const date = value ? fromIsoDate(value) : null;
  return date ? formatDate(date) : 'Não informado';
}

function petSubtitle(stay: HostStay): string {
  const details = [SPECIES[stay.pet.species] ?? stay.pet.species, stay.pet.size ? SIZES[stay.pet.size] : null, stay.pet.breed];
  return details.filter(Boolean).join(' · ');
}

// Card de hospedagem em andamento (status checked_in), com a rotina do dia (#540) e o check-out.
export function HostStayCard({ stay, checkingOut, onCheckOut, onRoutine }: HostStayCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.stayIcon}>
          <Icon color={theme.colors.button} name="pets" size={theme.icon.medium} />
        </View>
        <Text style={styles.status}>EM ANDAMENTO</Text>
      </View>
      <View style={styles.personRow}>
        <View style={styles.detailText}>
          <Text style={styles.label}>Tutor</Text>
          <Text style={styles.value}>{stay.tutor.name}</Text>
        </View>
      </View>
      <View style={styles.personRow}>
        <View style={styles.detailText}>
          <Text style={styles.label}>Pet</Text>
          <Text style={styles.value}>{stay.pet.name}</Text>
          <Text style={styles.muted}>{petSubtitle(stay)}</Text>
        </View>
      </View>
      <View style={styles.dateRow}>
        <View style={styles.dateBlock}>
          <Text style={styles.label}>Check-in</Text>
          <Text style={styles.value}>{dateLabel(stay.startDate)}</Text>
        </View>
        <View style={styles.dateBlock}>
          <Text style={styles.label}>Saída prevista</Text>
          <Text style={styles.value}>{dateLabel(stay.endDate)}</Text>
        </View>
      </View>
      <View>
        <Text style={styles.label}>Valor total</Text>
        <Text style={styles.total}>{formatCurrency(stay.totalValue)}</Text>
      </View>
      <OutlineButton onPress={onRoutine} title="Registrar rotina" />
      <Button loading={checkingOut} onPress={onCheckOut} title="Concluir check-out" />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
    gap: theme.spacing.medium,
    padding: theme.spacing.medium,
  },
  topRow: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  stayIcon: {
    alignItems: 'center',
    backgroundColor: theme.colors.selectedTint,
    borderRadius: theme.radius.badge,
    height: theme.spacing.serviceIcon,
    justifyContent: 'center',
    width: theme.spacing.serviceIcon,
  },
  status: {
    alignSelf: 'flex-start',
    backgroundColor: theme.colors.selectedTint,
    borderRadius: theme.radius.round,
    color: theme.colors.button,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.captionSmall,
    paddingHorizontal: theme.spacing.small,
    paddingVertical: theme.spacing.tiny,
  },
  personRow: {
    flexDirection: 'row',
  },
  detailText: {
    flex: 1,
  },
  label: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
  value: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.button,
  },
  muted: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.tiny,
  },
  dateRow: {
    borderTopColor: theme.colors.divider,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: theme.spacing.medium,
    paddingTop: theme.spacing.medium,
  },
  dateBlock: {
    flex: 1,
  },
  total: {
    color: theme.colors.button,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
  },
});
