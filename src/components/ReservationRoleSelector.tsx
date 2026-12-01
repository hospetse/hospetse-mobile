import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { theme } from '../constants/theme';
import { getCurrentUser } from '../services/users';
import type { ProviderType } from '../services/hosts';
import { RESERVATION_PROVIDER_LABELS, type ReservationsTabPath } from '../utils/reservationsTab';

export function ReservationRoleSelector({ currentPath, provider }: { currentPath: ReservationsTabPath; provider: ProviderType }) {
  const [isTutor, setIsTutor] = useState(false);

  useEffect(() => {
    let active = true;
    getCurrentUser().then((user) => {
      if (active) setIsTutor(user.profile.status === 'complete');
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  if (!isTutor) return null;

  const options = [
    { label: 'Tutor', path: '/minhas-contratacoes' },
    { label: RESERVATION_PROVIDER_LABELS[provider], path: '/reservas' },
  ] as const;

  return (
    <View accessibilityRole="tablist" style={styles.options}>
      {options.map(({ label, path }) => {
        const selected = currentPath === path;
        return (
          <TouchableOpacity
            key={path}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => { if (!selected) router.replace(path); }}
            style={[styles.option, selected && styles.selected]}
          >
            <Text style={styles.label}>{label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  options: {
    backgroundColor: theme.colors.white,
    borderRadius: theme.radius.card,
    flexDirection: 'row',
    gap: theme.spacing.tiny,
    marginTop: theme.spacing.medium,
    padding: theme.spacing.tiny,
  },
  option: {
    alignItems: 'center',
    borderRadius: theme.radius.button,
    flex: 1,
    justifyContent: 'center',
    minHeight: theme.spacing.footer,
    padding: theme.spacing.small,
  },
  selected: { backgroundColor: theme.colors.button },
  label: { color: theme.colors.title, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.button, textAlign: 'center' },
});
