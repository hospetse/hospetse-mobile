import DateTimePicker from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { theme } from '../constants/theme';
import { FieldError } from './FieldError';
import { FormField } from './FormField';
import { Icon } from './Icon';

type TimeFieldProps = {
  label: string;
  // HH:MM, ou vazio quando ainda não foi escolhido
  value: string;
  onChange: (value: string) => void;
  error?: string;
};

const pad = (value: number) => String(value).padStart(2, '0');
const toText = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

function toDate(value: string): Date {
  const date = new Date();
  const [hours, minutes] = value.split(':').map(Number);
  if (Number.isFinite(hours) && Number.isFinite(minutes)) date.setHours(hours, minutes, 0, 0);
  return date;
}

// Hora com o seletor do sistema (roda no iOS e no Android em 24 h). Na web, o seletor nativo não existe: vira texto HH:MM
export function TimeField({ label, value, onChange, error }: TimeFieldProps) {
  const [open, setOpen] = useState(false);

  if (Platform.OS === 'web') {
    return <FormField error={error} label={label} maxLength={5} onChangeText={onChange} placeholder="HH:MM" value={value} />;
  }

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        accessibilityHint={error}
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityValue={{ text: value || 'não escolhida' }}
        onPress={() => {
          // Abrir sem valor já preenche a hora atual, que é a escolha mais comum
          if (!value) onChange(toText(new Date()));
          setOpen(!open);
        }}
        style={[styles.input, error ? styles.inputError : null]}
      >
        <Text style={value ? styles.value : styles.placeholder}>{value || 'Toque para escolher a hora'}</Text>
        <Icon color={theme.colors.subtitle} name="hourglass_top" size={theme.icon.medium} />
      </TouchableOpacity>
      {open ? (
        <View>
          <DateTimePicker
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            is24Hour
            locale="pt-BR"
            mode="time"
            onDismiss={() => setOpen(false)}
            onValueChange={(_, date) => {
              onChange(toText(date));
              // No Android o seletor é uma janela: fecha ao escolher. No iOS fica aberto até o "Pronto"
              if (Platform.OS === 'android') setOpen(false);
            }}
            value={toDate(value)}
          />
          {Platform.OS === 'ios' ? (
            <TouchableOpacity accessibilityRole="button" onPress={() => setOpen(false)} style={styles.done}>
              <Text style={styles.doneText}>Pronto</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      <FieldError message={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    alignSelf: 'stretch',
  },
  label: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.caption,
    marginBottom: theme.spacing.tiny,
  },
  input: {
    alignItems: 'center',
    backgroundColor: theme.colors.input,
    borderColor: theme.colors.input,
    borderRadius: theme.radius.input,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    minHeight: theme.spacing.footer,
    paddingHorizontal: theme.spacing.input,
  },
  inputError: {
    borderColor: theme.colors.error,
  },
  value: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  placeholder: {
    color: theme.colors.placeholder,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
  },
  done: {
    alignSelf: 'flex-end',
    paddingHorizontal: theme.spacing.medium,
    paddingVertical: theme.spacing.small,
  },
  doneText: {
    color: theme.colors.button,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.button,
  },
});
