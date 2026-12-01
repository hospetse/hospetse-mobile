import { StyleSheet, Text, View } from 'react-native';

import { theme } from '../constants/theme';
import { HostStay } from '../services/hostReservations';
import { formatDate, fromIsoDate } from '../utils/calendar';
import { formatCurrency } from '../utils/money';
import { formatStayAddress } from '../utils/hostStays';
import { Button } from './Button';
import { OutlineButton } from './OutlineButton';
import { Icon } from './Icon';

type HostStayCardProps = {
  stay: HostStay;
  // Há uma ação em andamento nesta hospedagem (envio em curso)
  busy: boolean;
  // A data de início já chegou, então o check-in pode ser feito
  canCheckIn: boolean;
  onCheckIn: () => void;
  onCheckOut: () => void;
  // Registro da rotina do dia; só aparece em hospedagem em andamento (#539)
  onRoutine?: () => void;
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

// Card de hospedagem confirmada (aguarda o check-in) ou em andamento (com check-out).
// Os dados de contato do Tutor só aparecem depois do check-in, como manda o back-end.
export function HostStayCard({ stay, busy, canCheckIn, onCheckIn, onCheckOut, onRoutine }: HostStayCardProps) {
  const inProgress = stay.status === 'checked_in';
  const address = formatStayAddress(stay.tutor.address);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.stayIcon}>
          <Icon color={theme.colors.button} name="pets" size={theme.icon.medium} />
        </View>
        <Text style={styles.status}>{inProgress ? 'EM ANDAMENTO' : 'CONFIRMADA'}</Text>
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
      {inProgress ? (
        <View style={styles.contact}>
          <Text style={styles.label}>Contato do Tutor</Text>
          <Text style={styles.value}>{stay.tutor.phone ?? 'Telefone não informado'}</Text>
          {address ? <Text style={styles.muted}>{address}</Text> : null}
        </View>
      ) : null}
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
      {inProgress ? (
        <>
          {onRoutine ? <OutlineButton onPress={onRoutine} title="Registrar rotina" /> : null}
          <Button loading={busy} onPress={onCheckOut} title="Concluir check-out" />
        </>
      ) : canCheckIn ? (
        <Button loading={busy} onPress={onCheckIn} title="Fazer check-in" />
      ) : (
        <Text style={styles.muted}>Check-in liberado em {dateLabel(stay.startDate)}.</Text>
      )}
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
  contact: {
    backgroundColor: theme.colors.background,
    borderRadius: theme.radius.badge,
    gap: theme.spacing.tiny,
    padding: theme.spacing.small,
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
