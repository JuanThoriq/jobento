import { useEffect, useState } from 'react';
import { Platform, Pressable, Share, StyleSheet, Text, TextInput, View } from 'react-native';

import { BentoCard, Screen, SectionTitle } from '@/components/ui';
import { useStore } from '@/hooks/useStore';
import { colors, radius, spacing } from '@/theme';

/**
 * Settings tab: editable goals, data management, sources & disclaimer.
 * Confirmations use inline two-step buttons instead of Alert, because
 * Alert behaves differently on web — this works everywhere.
 */
export default function SettingsScreen() {
  const { state, setGoals, resetDemoData, clearAllData, cloudUser } = useStore();
  const [calories, setCalories] = useState(String(state.goals.calories));
  const [protein, setProtein] = useState(String(state.goals.protein));
  const [water, setWater] = useState(String(state.goals.waterMl));
  const [saved, setSaved] = useState(false);
  const [confirm, setConfirm] = useState<'reset' | 'clear' | null>(null);
  const [exported, setExported] = useState(false);

  // Keep inputs in sync if goals change elsewhere (e.g. demo reset).
  useEffect(() => {
    setCalories(String(state.goals.calories));
    setProtein(String(state.goals.protein));
    setWater(String(state.goals.waterMl));
  }, [state.goals]);

  const saveGoals = () => {
    const clamp = (v: string, min: number, max: number, fallback: number) => {
      const num = Number(v.replace(',', '.'));
      return Number.isFinite(num) && num > 0
        ? Math.min(max, Math.max(min, Math.round(num)))
        : fallback;
    };
    setGoals({
      calories: clamp(calories, 800, 6000, state.goals.calories),
      protein: clamp(protein, 10, 400, state.goals.protein),
      waterMl: clamp(water, 250, 8000, state.goals.waterMl),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const exportJSON = async () => {
    const json = JSON.stringify(state, null, 2);
    try {
      if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(json);
      } else {
        await Share.share({ title: 'Ekspor data JoBento', message: json });
      }
      setExported(true);
      setTimeout(() => setExported(false), 2500);
    } catch {
      // User cancelled the share sheet — nothing to do.
    }
  };

  return (
    <Screen>
      <Text style={styles.title}>Pengaturan</Text>

      <BentoCard index={0}>
        <SectionTitle>Target harian</SectionTitle>
        <Text style={styles.blurb}>
          Nilai awal mengikuti rata-rata AKG Indonesia 2019 (±2.100 kkal, 57 g protein).
          Sesuaikan dengan tubuh dan aktivitasmu — ini target acuan, bukan saran medis.
        </Text>
        <GoalInput label="Kalori (kkal)" value={calories} onChange={setCalories} />
        <GoalInput label="Protein (g)" value={protein} onChange={setProtein} />
        <GoalInput label="Air (ml)" value={water} onChange={setWater} />
        <Pressable style={styles.primaryBtn} onPress={saveGoals}>
          <Text style={styles.primaryBtnText}>{saved ? 'Tersimpan' : 'Simpan target'}</Text>
        </Pressable>
      </BentoCard>

      <CloudCard index={1} />

      <BentoCard index={2}>
        <SectionTitle>Data kamu</SectionTitle>
        <Text style={styles.blurb}>
          {state.meals.length} makanan tersimpan di perangkat ini
          {cloudUser
            ? ' dan tersinkron ke akun Supabase kamu.'
            : '. Mode lokal: data tidak dikirim ke mana pun.'}
        </Text>
        <Pressable style={styles.secondaryBtn} onPress={exportJSON}>
          <Text style={styles.secondaryBtnText}>
            {exported
              ? Platform.OS === 'web'
                ? 'Tersalin ke clipboard'
                : 'Ekspor siap'
              : 'Ekspor data (JSON)'}
          </Text>
        </Pressable>

        {confirm === 'reset' ? (
          <ConfirmRow
            text="Ganti data sekarang dengan data contoh?"
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              resetDemoData();
              setConfirm(null);
            }}
          />
        ) : (
          <Pressable style={styles.secondaryBtn} onPress={() => setConfirm('reset')}>
            <Text style={styles.secondaryBtnText}>Atur ulang data contoh</Text>
          </Pressable>
        )}

        {confirm === 'clear' ? (
          <ConfirmRow
            text="Hapus SEMUA makanan dan catatan air?"
            danger
            onCancel={() => setConfirm(null)}
            onConfirm={() => {
              clearAllData();
              setConfirm(null);
            }}
          />
        ) : (
          <Pressable style={styles.dangerBtn} onPress={() => setConfirm('clear')}>
            <Text style={styles.dangerBtnText}>Hapus semua data</Text>
          </Pressable>
        )}
      </BentoCard>

      <BentoCard index={3}>
        <SectionTitle>Tentang JoBento</SectionTitle>
        <Text style={styles.body}>
          JoBento mencatat makanan per bulan, lengkap dengan makro dan mikronutrien. Nilai acuan
          memakai FDA Daily Values dan target awal AKG Indonesia 2019 (Permenkes No. 28/2019).
          Nilai makanan siap pakai adalah perkiraan berdasarkan USDA FoodData Central untuk
          hidangan sejenis — resep asli bisa berbeda.
        </Text>
        <Text style={styles.body}>
          Ini informasi gizi umum, bukan saran medis pribadi. Untuk panduan personal,
          konsultasikan ke dokter atau ahli gizi.
        </Text>
        <Text style={styles.body}>
          Dibuat dengan Expo + React Native + TypeScript. Animasi memakai React Native
          Reanimated (padanan GSAP untuk aplikasi native).
        </Text>
      </BentoCard>
    </Screen>
  );
}

/**
 * Akun & sinkronisasi Supabase. Tiga keadaan:
 *  - belum dikonfigurasi (.env kosong) -> mode lokal, tanpa form login
 *  - sudah dikonfigurasi, belum login -> form masuk/daftar sederhana
 *  - sudah login -> status sinkron + tombol sinkron/keluar
 * Mode tamu/lokal selalu boleh dipakai, login itu opsional.
 */
function CloudCard({ index }: { index: number }) {
  const {
    state, cloudConfigured, cloudUser, syncStatus, syncError,
    signIn, signUp, signOut, syncNow,
  } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'masuk' | 'daftar'>('masuk');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const statusText = !cloudConfigured
    ? 'Mode lokal'
    : !cloudUser
      ? 'Mode lokal — belum masuk'
      : syncStatus === 'menyinkronkan'
        ? 'Menyinkronkan…'
        : syncStatus === 'gagal'
          ? 'Sinkron gagal, akan dicoba lagi'
          : state.lastSyncedAt
            ? `Terhubung · Terakhir sinkron ${new Date(state.lastSyncedAt).toLocaleString('id-ID')}`
            : 'Terhubung';

  const submit = async () => {
    setBusy(true);
    setMessage(null);
    try {
      if (mode === 'daftar') {
        const { needsConfirmation } = await signUp(email.trim(), password);
        setMessage(
          needsConfirmation
            ? 'Akun dibuat. Cek email kamu untuk konfirmasi, lalu masuk di sini.'
            : 'Akun dibuat dan kamu sudah masuk. Data mulai tersinkron.',
        );
      } else {
        await signIn(email.trim(), password);
        setMessage('Berhasil masuk. Data mulai tersinkron.');
      }
      setPassword('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Gagal, coba lagi ya.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BentoCard index={index}>
      <SectionTitle>Akun & sinkronisasi</SectionTitle>
      <Text style={styles.blurb}>
        {statusText}
        {cloudUser ? `\nMasuk sebagai ${cloudUser.email}` : ''}
      </Text>

      {!cloudConfigured ? (
        <Text style={styles.body}>
          Supabase belum dikonfigurasi, jadi JoBento jalan 100% lokal di HP ini.
          Untuk mengaktifkan sinkronisasi cloud, isi file .env (lihat .env.example
          dan README), lalu restart Expo.
        </Text>
      ) : cloudUser ? (
        <>
          {syncError && syncStatus === 'gagal' ? (
            <Text style={styles.body}>Terakhir gagal: {syncError}</Text>
          ) : null}
          <Pressable
            style={styles.primaryBtn}
            onPress={() => void syncNow()}
            disabled={syncStatus === 'menyinkronkan'}>
            <Text style={styles.primaryBtnText}>
              {syncStatus === 'menyinkronkan' ? 'Menyinkronkan…' : 'Sinkronkan sekarang'}
            </Text>
          </Pressable>
          <Pressable style={styles.secondaryBtn} onPress={() => void signOut()}>
            <Text style={styles.secondaryBtnText}>Keluar</Text>
          </Pressable>
        </>
      ) : (
        <>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor={colors.muted}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            style={styles.authInput}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Kata sandi"
            placeholderTextColor={colors.muted}
            secureTextEntry
            style={styles.authInput}
          />
          <Pressable style={styles.primaryBtn} onPress={() => void submit()} disabled={busy}>
            <Text style={styles.primaryBtnText}>
              {busy ? 'Sebentar…' : mode === 'masuk' ? 'Masuk' : 'Daftar'}
            </Text>
          </Pressable>
          <Pressable
            style={styles.secondaryBtn}
            onPress={() => setMode(mode === 'masuk' ? 'daftar' : 'masuk')}>
            <Text style={styles.secondaryBtnText}>
              {mode === 'masuk' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk'}
            </Text>
          </Pressable>
          <Text style={styles.blurb}>
            Tanpa masuk pun JoBento tetap bisa dipakai penuh secara lokal.
          </Text>
        </>
      )}
      {message ? <Text style={styles.body}>{message}</Text> : null}
    </BentoCard>
  );
}

function GoalInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <View style={styles.inputRow}>
      <Text style={styles.inputLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        inputMode="numeric"
        style={styles.input}
      />
    </View>
  );
}

function ConfirmRow({
  text,
  danger,
  onCancel,
  onConfirm,
}: {
  text: string;
  danger?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <View style={styles.confirmBox}>
      <Text style={styles.confirmText}>{text}</Text>
      <View style={styles.confirmBtns}>
        <Pressable style={styles.secondaryBtnSmall} onPress={onCancel}>
          <Text style={styles.secondaryBtnText}>Batal</Text>
        </Pressable>
        <Pressable
          style={[styles.confirmBtn, danger && { backgroundColor: colors.danger }]}
          onPress={onConfirm}>
          <Text style={styles.primaryBtnText}>Ya, lanjutkan</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: '800', color: colors.ink },
  blurb: { fontSize: 12.5, color: colors.muted, lineHeight: 17, marginBottom: spacing.md },
  body: { fontSize: 13.5, color: colors.ink, lineHeight: 19, marginBottom: spacing.sm },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.xs,
  },
  inputLabel: { fontSize: 14, fontWeight: '600', color: colors.ink },
  input: {
    width: 110,
    backgroundColor: colors.cardWarm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    fontWeight: '700',
    color: colors.ink,
    textAlign: 'right',
  },
  authInput: {
    backgroundColor: colors.cardWarm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  primaryBtn: {
    marginTop: spacing.md,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  primaryBtnText: { color: colors.onAccent, fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.cardWarm,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  secondaryBtnText: { color: colors.ink, fontWeight: '600', fontSize: 14 },
  dangerBtn: {
    marginTop: spacing.sm,
    backgroundColor: colors.dangerSoft,
    borderRadius: radius.pill,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  dangerBtnText: { color: colors.danger, fontWeight: '600', fontSize: 14 },
  confirmBox: {
    marginTop: spacing.sm,
    backgroundColor: colors.cardWarm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  confirmText: { fontSize: 13.5, fontWeight: '600', color: colors.ink },
  confirmBtns: { flexDirection: 'row', gap: spacing.sm },
  secondaryBtnSmall: {
    flex: 1,
    backgroundColor: colors.cardWarm,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  confirmBtn: {
    flex: 1,
    backgroundColor: colors.accent,
    borderRadius: radius.pill,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
});
