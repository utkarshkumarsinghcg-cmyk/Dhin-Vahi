import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet } from 'react-native';
import { CustomerForm } from '@/components/CustomerForm';
import { Card } from '@/components/Card';
import { Header } from '@/components/Header';
import { Screen } from '@/components/Screen';
import { createCustomer, type CustomerInput } from '@/db/customers';
import { spacing } from '@/theme/theme';

export default function AddCustomerScreen() {
  const { t } = useTranslation();
  const router = useRouter();

  const save = async (input: CustomerInput) => {
    await createCustomer(input);
    if (router.canGoBack()) router.back();
    else router.replace('/customers');
  };

  return (
    <Screen scroll>
      <Header title={t('customers.add')} onBack={() => router.back()} />
      <Card style={styles.card}>
        <CustomerForm submitLabel={t('common.save')} onSubmit={save} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { paddingTop: spacing.lg },
});
