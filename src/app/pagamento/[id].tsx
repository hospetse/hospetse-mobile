import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, ScrollViewInstance, StyleSheet, Text, TextInputInstance, TouchableOpacity, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { ErrorModal } from '../../components/ErrorModal';
import { FormField } from '../../components/FormField';
import { Icon } from '../../components/Icon';
import { Skeleton } from '../../components/Skeleton';
import { theme } from '../../constants/theme';
import {
  CardInput,
  formatCardExpiration,
  formatCardNumber,
  getReservation,
  newPaymentIdempotencyKey,
  payReservation,
  paymentErrorMessage,
  tokenizeTestCard,
  validateCard,
  PaymentError,
  PaymentReceipt,
  PaymentValidationErrors,
} from '../../services/tutorPayments';
import { TutorReservation } from '../../services/tutorReservations';
import { formatDate, fromIsoDate } from '../../utils/calendar';
import { formatCurrency } from '../../utils/money';

type LoadState = 'loading' | 'ready' | 'not-found' | 'error';

type PaymentFailure = { title: string; message: string; kind?: PaymentError['kind'] } | null;

const EMPTY_CARD: CardInput = {
  number: '',
  holderName: '',
  expiration: '',
  cvv: '',
};

export default function PaymentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [reservation, setReservation] = useState<TutorReservation | null>(null);
  const [state, setState] = useState<LoadState>('loading');
  const [card, setCard] = useState<CardInput>(EMPTY_CARD);
  const [errors, setErrors] = useState<PaymentValidationErrors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState<PaymentFailure>(null);
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null);
  const paymentKey = useRef<string | null>(null);
  const sendingNow = useRef(false);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const numberRef = useRef<TextInputInstance>(null);
  const holderRef = useRef<TextInputInstance>(null);
  const expirationRef = useRef<TextInputInstance>(null);
  const cvvRef = useRef<TextInputInstance>(null);

  useEffect(() => {
    let active = true;
    getReservation(id)
      .then((found) => {
        if (!active) return;
        setReservation(found);
        setState(found ? 'ready' : 'not-found');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [id]);

  function updateCard(field: keyof CardInput, value: string) {
    const formatted = field === 'number'
      ? formatCardNumber(value)
      : field === 'expiration'
        ? formatCardExpiration(value)
        : field === 'cvv'
          ? value.replace(/\D/g, '').slice(0, 4)
          : value;
    setCard((current) => ({ ...current, [field]: formatted }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function focusFirstError(nextErrors: PaymentValidationErrors) {
    const firstField = (['number', 'holderName', 'expiration', 'cvv'] as const).find((field) => nextErrors[field]);
    const fields = { number: numberRef, holderName: holderRef, expiration: expirationRef, cvv: cvvRef };
    if (firstField) {
      fields[firstField].current?.focus();
    }
  }

  async function handlePay() {
    if (!reservation || sendingNow.current) return;
    const nextErrors = validateCard(card);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    if (!paymentKey.current) {
      paymentKey.current = newPaymentIdempotencyKey();
    }
    sendingNow.current = true;
    setSending(true);
    setFailure(null);
    try {
      const token = await tokenizeTestCard(card);
      const paid = await payReservation(reservation, token, paymentKey.current);
      setReceipt(paid);
    } catch (error) {
      const kind = (error as PaymentError | undefined)?.kind;
      // Recusa encerra a tentativa: a próxima precisa de chave nova, senão o back-end devolve a mesma recusa
      if (kind === 'declined') paymentKey.current = null;
      setFailure({ ...paymentErrorMessage(error), kind });
    } finally {
      sendingNow.current = false;
      setSending(false);
    }
  }

  // Perfil incompleto ou conta inapta: tentar de novo repetiria a recusa (mesmo padrão do #605)
  function closeFailure() {
    const kind = failure?.kind;
    setFailure(null);
    if (kind === 'profile-incomplete') router.push('/perfil/editar');
    else if (kind === 'account-restricted') router.back();
  }

  if (state === 'loading') {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <View style={styles.loading}>
          <Skeleton height={28} width={220} />
          <Skeleton height={180} radius={theme.radius.card} width="100%" />
          <Skeleton height={48} width="100%" />
        </View>
      </SafeAreaView>
    );
  }

  if (state !== 'ready' || !reservation) {
    return (
      <SafeAreaView edges={['top']} style={[styles.screen, styles.message]}>
        <Text accessibilityRole="header" style={styles.messageTitle}>
          {state === 'not-found' ? 'Contratação não encontrada' : 'Algo deu errado'}
        </Text>
        <Text style={styles.messageText}>
          {state === 'not-found'
            ? 'Essa contratação não está disponível para pagamento.'
            : 'Não foi possível carregar os dados do pagamento.'}
        </Text>
        <Button onPress={() => router.back()} title="Voltar" />
      </SafeAreaView>
    );
  }

  if (receipt) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <ScrollView contentContainerStyle={styles.success}>
          <View style={styles.successIcon}><Icon color={theme.colors.white} name="check" size={theme.icon.huge} /></View>
          <Text accessibilityRole="header" style={styles.successTitle}>Pagamento aprovado!</Text>
          <Text style={styles.successText}>Sua contratação foi confirmada.</Text>
          <View style={styles.receipt}>
            <ReceiptRow label="Valor" value={formatCurrency(receipt.amount)} />
            <ReceiptRow label="Cartão" value={`•••• ${receipt.lastFour}`} />
            <ReceiptRow label="Comprovante" value={receipt.id} />
          </View>
          <Button onPress={() => router.replace('/minhas-contratacoes')} title="Ver minhas contratações" />
          <TouchableOpacity accessibilityRole="button" onPress={() => router.dismissTo('/home')} style={styles.homeLink}>
            <Text style={styles.link}>Voltar para Início</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <KeyboardAvoidingView
        behavior="height"
        style={styles.keyboard}
      >
        <ScrollView
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          style={styles.formScroll}
        >
        <TouchableOpacity accessibilityLabel="Voltar" accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
          <Icon color={theme.colors.title} name="arrow_back" size={theme.icon.large} />
        </TouchableOpacity>
        <Text accessibilityRole="header" style={styles.title}>Pagamento</Text>
        <Text style={styles.subtitle}>Confirme o pagamento da sua contratação.</Text>

        <View style={styles.summary}>
          <Text style={styles.summaryTitle}>{reservation.hostName}</Text>
          <Text style={styles.summaryText}>{reservation.petName}</Text>
          <Text style={styles.summaryText}>{formatReservationDate(reservation.startDate)} a {formatReservationDate(reservation.endDate)}</Text>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total</Text>
            <Text style={styles.totalValue}>{formatCurrency(reservation.totalValue)}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Dados do cartão</Text>
        <Text style={styles.security}>Ambiente de teste: use um cartão de teste do Stripe. O app não salva o número nem o código de segurança.</Text>
        <FormField
          error={errors.number}
          inputRef={numberRef}
          keyboardType="number-pad"
          label="Número do cartão"
          maxLength={19}
          onChangeText={(value) => updateCard('number', value)}
          placeholder="0000 0000 0000 0000"
          value={card.number}
        />
        <FormField
          error={errors.holderName}
          inputRef={holderRef}
          autoCapitalize="characters"
          label="Nome no cartão"
          onChangeText={(value) => updateCard('holderName', value)}
          placeholder="NOME COMPLETO"
          value={card.holderName}
        />
        <View style={styles.cardRow}>
          <View style={styles.cardField}>
            <FormField
              error={errors.expiration}
              inputRef={expirationRef}
              keyboardType="number-pad"
              label="Validade"
              maxLength={5}
              onChangeText={(value) => updateCard('expiration', value)}
              placeholder="MM/AA"
              value={card.expiration}
            />
          </View>
          <View style={styles.cardField}>
            <FormField
              error={errors.cvv}
              inputRef={cvvRef}
              keyboardType="number-pad"
              label="CVV"
              maxLength={4}
              onChangeText={(value) => updateCard('cvv', value)}
              placeholder="123"
              secureTextEntry
              value={card.cvv}
            />
          </View>
        </View>
        </ScrollView>
        <View style={[styles.footer, { paddingBottom: insets.bottom + theme.spacing.medium }]}>
          {sending ? <Text accessibilityLiveRegion="polite" style={styles.processing}>Processando pagamento…</Text> : null}
          <Button loading={sending} onPress={handlePay} title="Pagar agora" />
        </View>
      </KeyboardAvoidingView>
      <ErrorModal
        buttonTitle={failure?.kind === 'profile-incomplete' ? 'Completar perfil' : failure?.kind === 'account-restricted' ? 'Entendi' : 'Tentar novamente'}
        message={failure?.message ?? ''}
        onClose={closeFailure}
        title={failure?.title ?? ''}
        visible={failure !== null}
      />
    </SafeAreaView>
  );
}

function formatReservationDate(value: string): string {
  const date = fromIsoDate(value);
  return date ? `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}` : value;
}

function ReceiptRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.receiptRow}>
      <Text style={styles.receiptLabel}>{label}</Text>
      <Text style={styles.receiptValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { backgroundColor: theme.colors.background, flex: 1 },
  keyboard: { flex: 1 },
  formScroll: { flex: 1 },
  content: { flexGrow: 1, padding: theme.spacing.page, paddingBottom: theme.spacing.page },
  loading: { gap: theme.spacing.large, padding: theme.spacing.page },
  backButton: { alignSelf: 'flex-start', padding: theme.spacing.tiny },
  title: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.title, marginTop: theme.spacing.medium },
  subtitle: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.small },
  summary: { backgroundColor: theme.colors.white, borderRadius: theme.radius.card, boxShadow: theme.shadow.soft, marginTop: theme.spacing.page, padding: theme.spacing.large },
  summaryTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.cardTitle },
  summaryText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.tiny },
  totalRow: { alignItems: 'center', borderTopColor: theme.colors.divider, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: theme.spacing.medium, paddingTop: theme.spacing.medium },
  totalLabel: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.button },
  totalValue: { color: theme.colors.button, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle },
  sectionTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle, marginTop: theme.spacing.page },
  processing: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.typography.caption, marginBottom: theme.spacing.small, textAlign: 'center' },
  security: { color: theme.colors.textMuted, fontFamily: theme.fonts.regular, fontSize: theme.typography.caption, marginBottom: theme.spacing.medium, marginTop: theme.spacing.small },
  cardRow: { flexDirection: 'row', gap: theme.spacing.medium },
  cardField: { flex: 1 },
  footer: { backgroundColor: theme.colors.white, borderTopLeftRadius: theme.radius.card, borderTopRightRadius: theme.radius.card, boxShadow: theme.shadow.bar, paddingHorizontal: theme.spacing.page, paddingTop: theme.spacing.small },
  message: { justifyContent: 'center', padding: theme.spacing.page },
  messageTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.sectionTitle, textAlign: 'center' },
  messageText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.small, textAlign: 'center' },
  success: { flexGrow: 1, justifyContent: 'center', padding: theme.spacing.page },
  successIcon: { alignItems: 'center', alignSelf: 'center', backgroundColor: theme.colors.button, borderRadius: theme.radius.round, height: theme.spacing.successCircle, justifyContent: 'center', width: theme.spacing.successCircle },
  successTitle: { color: theme.colors.title, fontFamily: theme.fonts.bold, fontSize: theme.typography.title, marginTop: theme.spacing.large, textAlign: 'center' },
  successText: { color: theme.colors.text, fontFamily: theme.fonts.regular, fontSize: theme.typography.body, marginTop: theme.spacing.small, textAlign: 'center' },
  receipt: { backgroundColor: theme.colors.white, borderRadius: theme.radius.card, boxShadow: theme.shadow.soft, gap: theme.spacing.medium, marginTop: theme.spacing.page, padding: theme.spacing.large },
  receiptRow: { flexDirection: 'row', justifyContent: 'space-between' },
  receiptLabel: { color: theme.colors.subtitle, fontFamily: theme.fonts.regular, fontSize: theme.typography.body },
  receiptValue: { color: theme.colors.title, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.body },
  homeLink: { alignSelf: 'center', marginTop: theme.spacing.large },
  link: { color: theme.colors.button, fontFamily: theme.fonts.semiBold, fontSize: theme.typography.button },
});
