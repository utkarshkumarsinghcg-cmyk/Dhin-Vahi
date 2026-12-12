import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { CustomerForm } from '@/components/CustomerForm';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Screen } from '@/components/Screen';
import {
  getCustomer,
  setCustomerActive,
  updateCustomer,
  type CustomerInput,
} from '@/db/customers';
import type { Customer } from '@/db/schema';
import { colors, spacing } from '@/theme/theme';

export default function EditCustomerScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = Number(params.id);

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    getCustomer(id)
      .then((found) => {
        if (alive) setCustomer(found);
      })
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, [id]);

  const save = async (input: CustomerInput) => {
    await updateCustomer(id, input);
    if (router.canGoBack()) router.back();
    else router.replace(`/customer/${id}`);
  };

  const toggleActive = async (active: boolean) => {
    await setCustomerActive(id, active);
    setCustomer((current) => (current ? { ...current, active: active ? 1 : 0 } : current));
  };

  const confirmDeactivate = () => {
    if (!customer) return;
    Alert.alert(
      t('customers.deactivateTitle', { name: customer.name }),
      t('customers.deactivateMessage'),
      [
        { text: t('common.cancel'), style: 'cancel' },
        {
          text: t('customers.deactivate'),
          style: 'destructive',
          onPress: () => {
            void toggleActive(false);
          },
        },
      ],
    );
  };

  return (
    <Screen scroll>
      <Header title={t('customers.edit')} onBack={() => router.back()} />

      {!loaded ? (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.primary} size="large" />
        </View>
      ) : !customer ? (
        <EmptyState icon="person-outline" title={t('detail.notFound')} />
      ) : (
        <Card style={styles.formCard}>
          <CustomerForm initial={customer} submitLabel={t('common.save')} onSubmit={save}>
            <View style={styles.extra}>
              {customer.active === 1 ? (
                <Button
                  title={t('customers.deactivate')}
                  variant="danger"
                  onPress={confirmDeactivate}
                />
              ) : (
                <Button
                  title={t('customers.reactivate')}
                  variant="secondary"
                  onPress={() => {
                    void toggleActive(true);
                  }}
                />
              )}
            </View>
          </CustomerForm>
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { paddingVertical: spacing.xxl * 2, alignItems: 'center' },
  formCard: { paddingTop: spacing.lg },
  extra: { marginTop: spacing.md },
});
