import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import type { Rules, Status } from '../lib/types';
import { STATUS_META } from '../lib/types';
import { colors, radius, type } from '../theme';
import { Button, Chip } from './ui';

export function RulesForm({ initialStatus, initial, onSave }: { initialStatus: Status; initial: Rules; onSave: (s: Status, r: Rules) => void }) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [approval, setApproval] = useState(initial.approval ?? '');
  const [maxSize, setMaxSize] = useState(initial.maxSize ?? '');
  const [duration, setDuration] = useState(initial.duration ?? '');
  const [notes, setNotes] = useState(initial.notes ?? '');
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={type.label}>Can people post here?</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {(['allowed', 'ask', 'no', 'unknown'] as const).map((s) => (
          <Chip key={s} label={STATUS_META[s].short} selected={status === s} color={STATUS_META[s].color} onPress={() => setStatus(s)} />
        ))}
      </View>
      <Field label="Who approves (optional)" value={approval} onChange={setApproval} placeholder="e.g. Front desk, manager" />
      <Field label="Max size (optional)" value={maxSize} onChange={setMaxSize} placeholder="e.g. 8.5 × 11 in" />
      <Field label="Stays up for (optional)" value={duration} onChange={setDuration} placeholder="e.g. 2 weeks" />
      <Field label="Notes (optional)" value={notes} onChange={setNotes} placeholder="Anything that helps" multiline />
      <Button label="Save" style={{ marginTop: 14 }} onPress={() => onSave(status, { approval: approval || undefined, maxSize: maxSize || undefined, duration: duration || undefined, notes: notes || undefined })} />
    </View>
  );
}

export function Field({ label, value, onChange, placeholder, multiline }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; multiline?: boolean }) {
  return (
    <View style={{ marginTop: 12 }}>
      <Text style={type.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.inkFaint}
        multiline={multiline}
        accessibilityLabel={label}
        style={[styles.input, multiline && { minHeight: 80, textAlignVertical: 'top' }]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  input: { marginTop: 6, backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, color: colors.ink },
});
