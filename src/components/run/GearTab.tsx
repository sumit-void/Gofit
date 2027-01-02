import { useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Card, Pressable, Sheet } from '../ui';
import { parseNum } from '../../lib/calculators';
import { confirm, toast } from '../../lib/feedback';
import { haptics } from '../../lib/haptics';
import { useStore } from '../../lib/store';
import { colors, fontSize, fontWeight, radius, spacing } from '../../lib/theme';

export function GearTab() {
  const shoes = useStore((s) => s.shoes);
  const addShoe = useStore((s) => s.addShoe);
  const retireShoe = useStore((s) => s.retireShoe);
  const updateShoe = useStore((s) => s.updateShoe);
  const deleteShoe = useStore((s) => s.deleteShoe);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [maxDist, setMaxDist] = useState('800');
  const [isDefault, setIsDefault] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.screenTitle}>Gear</Text>
        <Pressable onPress={() => setShowAdd(true)} style={styles.addBtn}>
          <Ionicons name="add" size={24} color={colors.brand.blue} />
        </Pressable>
      </View>

      {shoes.length === 0 ? (
        <Card style={styles.emptyCard}>
          <Ionicons name="footsteps-outline" size={48} color={colors.text.muted} />
          <Text style={styles.emptyText}>Track your shoes</Text>
          <Text style={styles.emptySub}>Add shoes to track distance and know when to replace them</Text>
          <Pressable onPress={() => setShowAdd(true)} style={styles.emptyBtn}>
            <Text style={styles.emptyBtnText}>Add Shoe</Text>
          </Pressable>
        </Card>
      ) : (
        shoes.map((shoe) => {
          const pct = shoe.totalDistance / shoe.maxDistance;
          const isWorn = pct >= 0.8;
          return (
            <Card key={shoe.id} style={{ ...styles.shoeCard, ...(shoe.retiredDate ? { opacity: 0.5 } : {}) }}>
              <View style={styles.shoeHeader}>
                <View style={styles.shoeLeft}>
                  <View style={[styles.shoeIcon, { backgroundColor: isWorn ? colors.status.errorBg : colors.brand.blueBg }]}>
                    <Ionicons name="footsteps" size={20}
                      color={isWorn ? colors.status.error : colors.brand.blue} />
                  </View>
                  <View>
                    <Text style={styles.shoeName}>{shoe.name}</Text>
                    <Text style={styles.shoeBrand}>{shoe.brand}</Text>
                  </View>
                </View>
                {shoe.isDefault && (
                  <View style={styles.defaultBadge}>
                    <Text style={styles.defaultBadgeText}>Default</Text>
                  </View>
                )}
              </View>
              <View style={styles.shoeStats}>
                <Text style={styles.shoeDistance}>{shoe.totalDistance.toFixed(1)} km</Text>
                <Text style={styles.shoeMax}> / {shoe.maxDistance} km</Text>
              </View>
              <View style={styles.goalTrack}>
                <View style={[styles.goalFill, {
                  width: `${Math.min(100, pct * 100)}%`,
                  backgroundColor: pct >= 0.8 ? colors.status.error : colors.brand.blue,
                }]} />
              </View>
              <View style={styles.shoeActions}>
                <Text style={styles.shoeRuns}>{shoe.totalRuns} runs</Text>
                {!shoe.retiredDate && !shoe.isDefault && (
                  <Pressable onPress={() => updateShoe(shoe.id, { isDefault: true })}>
                    <Text style={styles.defaultText}>Set default</Text>
                  </Pressable>
                )}
                {!shoe.retiredDate ? (
                  <Pressable onPress={() => retireShoe(shoe.id)}>
                    <Text style={styles.retireText}>Retire</Text>
                  </Pressable>
                ) : (
                  <Pressable onPress={() => confirm('Delete shoe?', 'Its distance history will be lost.', 'Delete', () => deleteShoe(shoe.id))} haptic="none">
                    <Text style={styles.retireText}>Delete</Text>
                  </Pressable>
                )}
              </View>
            </Card>
          );
        })
      )}

      {/* Add Shoe Modal */}
      <Sheet visible={showAdd} onClose={() => setShowAdd(false)} title="Add shoe">
            
              <Text style={styles.settingLabel}>Shoe Name</Text>
              <TextInput style={styles.textInput} value={name} onChangeText={setName}
                placeholder="Nike Pegasus 40" placeholderTextColor={colors.text.muted} />
              <Text style={styles.settingLabel}>Brand</Text>
              <TextInput style={styles.textInput} value={brand} onChangeText={setBrand}
                placeholder="Nike" placeholderTextColor={colors.text.muted} />
              <Text style={styles.settingLabel}>Max Distance (km)</Text>
              <TextInput style={styles.textInput} value={maxDist} onChangeText={setMaxDist}
                keyboardType="numeric" placeholderTextColor={colors.text.muted} />
              <View style={styles.switchRow}>
                <Text style={styles.settingLabel}>Set as Default</Text>
                <Switch value={isDefault} onValueChange={setIsDefault}
                  trackColor={{ false: colors.bg.elevated, true: colors.brand.blue }}
                  thumbColor="#fff" />
              </View>
              <Pressable
                onPress={() => {
                  if (!name.trim()) { haptics.error(); toast('Give your shoe a name'); return; }
                  addShoe({ name: name.trim(), brand: brand.trim(), maxDistance: parseNum(maxDist) || 800, isDefault });
                  setShowAdd(false);
                  setName(''); setBrand(''); setMaxDist('800'); setIsDefault(false);
                }}
                style={styles.saveGoalBtn}
              >
                <Text style={styles.saveGoalText}>Add Shoe</Text>
              </Pressable>
            
          </Sheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingTop: 20 },
  screenTitle: {
    fontSize: fontSize.xxxl, fontWeight: fontWeight.bold,
    color: colors.text.primary, marginBottom: spacing.lg,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  addBtn: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: colors.brand.blueBg, alignItems: 'center', justifyContent: 'center',
  },
  goalTrack: { height: 6, backgroundColor: colors.bg.elevated, borderRadius: 3, overflow: 'hidden', marginBottom: spacing.xs },
  goalFill: { height: '100%', backgroundColor: colors.brand.blue, borderRadius: 3 },
  shoeCard: { marginBottom: spacing.md },
  shoeHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  shoeLeft: { flexDirection: 'row', alignItems: 'center' },
  shoeIcon: {
    width: 40, height: 40, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', marginRight: spacing.md,
  },
  shoeName: { fontSize: fontSize.md, fontWeight: fontWeight.semibold, color: colors.text.primary },
  shoeBrand: { fontSize: fontSize.xs, color: colors.text.muted },
  defaultBadge: { backgroundColor: colors.brand.blueBg, paddingHorizontal: spacing.sm, paddingVertical: 2, borderRadius: radius.full },
  defaultBadgeText: { fontSize: fontSize.xs, color: colors.brand.blue, fontWeight: fontWeight.semibold },
  shoeStats: { flexDirection: 'row', alignItems: 'baseline', marginBottom: spacing.xs },
  shoeDistance: { fontSize: fontSize.lg, fontWeight: fontWeight.bold, color: colors.text.primary },
  shoeMax: { fontSize: fontSize.sm, color: colors.text.muted },
  shoeActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  shoeRuns: { fontSize: fontSize.xs, color: colors.text.muted },
  defaultText: { fontSize: fontSize.xs, color: colors.brand.blueLight },
  retireText: { fontSize: fontSize.xs, color: colors.status.error },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  settingLabel: { fontSize: fontSize.sm, color: colors.text.muted, marginBottom: spacing.xs, marginTop: spacing.sm },
  textInput: {
    backgroundColor: colors.bg.card, borderRadius: radius.md,
    paddingVertical: spacing.md, paddingHorizontal: spacing.lg,
    fontSize: fontSize.md, color: colors.text.primary,
    borderWidth: 1, borderColor: colors.border.subtle,
  },
  saveGoalBtn: {
    backgroundColor: colors.brand.blue, borderRadius: radius.md,
    paddingVertical: spacing.lg, alignItems: 'center', marginTop: spacing.lg,
  },
  saveGoalText: { color: '#fff', fontWeight: fontWeight.bold, fontSize: fontSize.md },
  emptyCard: { alignItems: 'center', paddingVertical: spacing.xxl },
  emptyText: { fontSize: fontSize.lg, fontWeight: fontWeight.semibold, color: colors.text.primary, marginTop: spacing.md },
  emptySub: { fontSize: fontSize.sm, color: colors.text.muted, marginTop: spacing.xs, textAlign: 'center', paddingHorizontal: spacing.lg },
  emptyBtn: {
    marginTop: spacing.lg, backgroundColor: colors.brand.blueBg,
    paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, borderRadius: radius.md,
  },
  emptyBtnText: { color: colors.brand.blue, fontWeight: fontWeight.semibold, fontSize: fontSize.sm },
});
