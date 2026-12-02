import { useState } from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../constants/theme';
import { formatTime, ROUTINE_LABEL, RoutineRecord } from '../utils/routineRecords';
import { Icon } from './Icon';

type RoutineRecordCardProps = {
  record: RoutineRecord;
};

// Um registro da rotina, fechado mostrando só a hora. Ao tocar, abre com cada parte (atividades, alimentação...)
export function RoutineRecordCard({ record }: RoutineRecordCardProps) {
  const [open, setOpen] = useState(false);
  const time = formatTime(record.registeredAt);
  return (
    <View style={styles.card}>
      <TouchableOpacity
        accessibilityLabel={`Registro das ${time}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen(!open)}
        style={styles.header}
      >
        <Text style={styles.time}>{time}</Text>
        <Text style={styles.count}>
          {record.items.length} {record.items.length === 1 ? 'item' : 'itens'}
        </Text>
        <Icon color={theme.colors.subtitle} name="expand_more" size={theme.icon.medium} />
      </TouchableOpacity>
      {open
        ? record.items.map((item) => (
            <View key={item.id}>
              <Text style={styles.label}>
                {ROUTINE_LABEL[item.type]}
                {item.administeredAt ? ` às ${formatTime(item.administeredAt)}` : ''}
              </Text>
              <Text style={styles.value}>{item.description}</Text>
              {item.photoUrl ? (
                <Image
                  accessibilityLabel={`Foto: ${ROUTINE_LABEL[item.type]}`}
                  source={{ uri: item.photoUrl }}
                  style={styles.photo}
                />
              ) : null}
            </View>
          ))
        : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    boxShadow: theme.shadow.soft,
    gap: theme.spacing.small,
    padding: theme.spacing.medium,
  },
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: theme.spacing.small,
  },
  time: {
    color: theme.colors.button,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.button,
  },
  count: {
    color: theme.colors.textMuted,
    flex: 1,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
  label: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
  },
  value: {
    color: theme.colors.title,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  photo: {
    aspectRatio: 4 / 3,
    backgroundColor: theme.colors.skeleton,
    borderRadius: theme.radius.badge,
    marginTop: theme.spacing.small,
    width: '100%',
  },
});
