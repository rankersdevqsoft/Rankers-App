import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { SkeletonLoader } from '../animations/SkeletonLoader';

const useSkeletonColors = () => {
  const { isDark, theme } = useTheme();
  return {
    isDark,
    cardBg: theme?.card || (isDark ? '#1E293B' : '#FFFFFF'),
    borderColor:
      theme?.border ||
      (isDark ? 'rgba(51, 65, 85, 0.75)' : '#E2E8F0'),
    innerBg: isDark ? 'rgba(15, 23, 42, 0.6)' : '#F8FAFC',
  };
};

const CardShell = ({ children, style }) => {
  const { cardBg, borderColor } = useSkeletonColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: cardBg, borderColor },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const PyqListSkeleton = ({ count = 4 }) => {
  const { innerBg, borderColor } = useSkeletonColors();
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={styles.listPad}
    >
      {Array.from({ length: count }).map((_, idx) => (
        <CardShell key={idx}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <SkeletonLoader width={78} height={18} borderRadius={6} />
              <SkeletonLoader
                width={90}
                height={26}
                borderRadius={8}
                style={styles.mt8}
              />
            </View>
            <View style={styles.alignEnd}>
              <SkeletonLoader width={92} height={24} borderRadius={12} />
              <SkeletonLoader
                width={66}
                height={11}
                borderRadius={5}
                style={styles.mt6}
              />
            </View>
          </View>

          <SkeletonLoader
            width="100%"
            height={5}
            borderRadius={3}
            style={styles.mv12}
          />

          <View
            style={[
              styles.stripBox,
              { backgroundColor: innerBg, borderColor },
            ]}
          >
            <SkeletonLoader width={58} height={13} borderRadius={5} />
            <SkeletonLoader width={54} height={13} borderRadius={5} />
            <SkeletonLoader width={54} height={13} borderRadius={5} />
          </View>

          <View style={[styles.rowGap10, styles.mt14]}>
            <SkeletonLoader
              width="72%"
              height={42}
              borderRadius={12}
              style={styles.flex1}
            />
            <SkeletonLoader width={82} height={42} borderRadius={12} />
          </View>
        </CardShell>
      ))}
    </ScrollView>
  );
};

export const PyqTestSkeleton = () => {
  const { innerBg, borderColor } = useSkeletonColors();
  return (
    <View style={styles.fullPad}>
      {/* Top bar placeholder */}
      <View style={[styles.rowBetween, styles.mb14]}>
        <SkeletonLoader width={38} height={38} borderRadius={11} />
        <SkeletonLoader width={140} height={22} borderRadius={8} />
        <SkeletonLoader width={68} height={32} borderRadius={10} />
      </View>

      {/* Progress strip */}
      <SkeletonLoader width="100%" height={6} borderRadius={4} style={styles.mb16} />

      {/* Question Card */}
      <CardShell>
        <View style={[styles.rowBetween, styles.mb12]}>
          <SkeletonLoader width={96} height={22} borderRadius={8} />
          <SkeletonLoader width={32} height={32} borderRadius={10} />
        </View>
        <SkeletonLoader width="96%" height={16} borderRadius={6} />
        <SkeletonLoader
          width="88%"
          height={16}
          borderRadius={6}
          style={styles.mt8}
        />
        <SkeletonLoader
          width="64%"
          height={16}
          borderRadius={6}
          style={styles.mt8}
        />

        {/* Options */}
        <View style={styles.mt20}>
          {[0, 1, 2, 3].map((opt) => (
            <View
              key={opt}
              style={[
                styles.optionBox,
                { backgroundColor: innerBg, borderColor },
              ]}
            >
              <SkeletonLoader width={24} height={24} borderRadius={12} />
              <SkeletonLoader
                width={opt % 2 === 0 ? '74%' : '62%'}
                height={14}
                borderRadius={6}
              />
            </View>
          ))}
        </View>
      </CardShell>

      {/* Bottom footer */}
      <View style={[styles.rowBetween, styles.mtAuto]}>
        <SkeletonLoader width={110} height={44} borderRadius={12} />
        <SkeletonLoader width={130} height={44} borderRadius={12} />
      </View>
    </View>
  );
};

export const ViewScoreListSkeleton = ({ count = 4 }) => {
  const { innerBg, borderColor } = useSkeletonColors();
  return (
    <View style={styles.listPadCompact}>
      {Array.from({ length: count }).map((_, idx) => (
        <CardShell key={idx}>
          <View style={styles.rowBetween}>
            <View style={styles.flex1}>
              <SkeletonLoader width={82} height={20} borderRadius={8} />
              <SkeletonLoader
                width="65%"
                height={18}
                borderRadius={7}
                style={styles.mt8}
              />
              <SkeletonLoader
                width={120}
                height={12}
                borderRadius={5}
                style={styles.mt6}
              />
            </View>
            <SkeletonLoader width={66} height={36} borderRadius={12} />
          </View>

          <View
            style={[
              styles.stripBox,
              styles.mt14,
              { backgroundColor: innerBg, borderColor },
            ]}
          >
            <SkeletonLoader width={62} height={14} borderRadius={5} />
            <SkeletonLoader width={62} height={14} borderRadius={5} />
            <SkeletonLoader width={62} height={14} borderRadius={5} />
          </View>

          <SkeletonLoader
            width="100%"
            height={40}
            borderRadius={11}
            style={styles.mt12}
          />
        </CardShell>
      ))}
    </View>
  );
};

export const ViewScoreDetailSkeleton = ({ count = 3 }) => (
  <View style={styles.mt8}>
    {Array.from({ length: count }).map((_, idx) => (
      <CardShell key={idx} style={styles.compactCard}>
        <View style={styles.rowBetween}>
          <SkeletonLoader width={88} height={20} borderRadius={8} />
          <SkeletonLoader width={64} height={20} borderRadius={8} />
        </View>
        <SkeletonLoader
          width="95%"
          height={15}
          borderRadius={6}
          style={styles.mt12}
        />
        <SkeletonLoader
          width="70%"
          height={15}
          borderRadius={6}
          style={styles.mt8}
        />
        <SkeletonLoader
          width="100%"
          height={36}
          borderRadius={10}
          style={styles.mt14}
        />
      </CardShell>
    ))}
  </View>
);

export const SavedQuestionsSkeleton = ({ count = 3 }) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={styles.fullPad}
  >
    <View style={[styles.rowBetween, styles.mb14]}>
      <SkeletonLoader width={38} height={38} borderRadius={11} />
      <SkeletonLoader width={170} height={22} borderRadius={8} />
      <SkeletonLoader width={38} height={38} borderRadius={11} />
    </View>

    <SkeletonLoader
      width={140}
      height={26}
      borderRadius={13}
      style={styles.mb12}
    />
    <SkeletonLoader
      width="100%"
      height={44}
      borderRadius={12}
      style={styles.mb16}
    />

    {Array.from({ length: count }).map((_, idx) => (
      <CardShell key={idx}>
        <View style={styles.rowBetween}>
          <SkeletonLoader width={108} height={22} borderRadius={8} />
          <SkeletonLoader width={30} height={30} borderRadius={9} />
        </View>
        <SkeletonLoader
          width="94%"
          height={15}
          borderRadius={6}
          style={styles.mt12}
        />
        <SkeletonLoader
          width="82%"
          height={15}
          borderRadius={6}
          style={styles.mt8}
        />
        <SkeletonLoader
          width="100%"
          height={38}
          borderRadius={10}
          style={styles.mt14}
        />
        <SkeletonLoader
          width="100%"
          height={38}
          borderRadius={10}
          style={styles.mt8}
        />
      </CardShell>
    ))}
  </ScrollView>
);

export const NotificationsSkeleton = ({ count = 6 }) => (
  <ScrollView
    showsVerticalScrollIndicator={false}
    contentContainerStyle={styles.fullPad}
  >
    {Array.from({ length: count }).map((_, idx) => (
      <CardShell key={idx} style={styles.notifCard}>
        <View style={styles.rowGap12}>
          <SkeletonLoader width={42} height={42} borderRadius={21} />
          <View style={styles.flex1}>
            <View style={styles.rowBetween}>
              <SkeletonLoader width="58%" height={14} borderRadius={6} />
              <SkeletonLoader width={46} height={11} borderRadius={5} />
            </View>
            <SkeletonLoader
              width="90%"
              height={12}
              borderRadius={5}
              style={styles.mt8}
            />
            <SkeletonLoader
              width="65%"
              height={12}
              borderRadius={5}
              style={styles.mt6}
            />
          </View>
        </View>
      </CardShell>
    ))}
  </ScrollView>
);

export const SupportTicketsSkeleton = ({ count = 4 }) => (
  <View style={styles.fullPad}>
    <View style={[styles.rowBetween, styles.mb16]}>
      <SkeletonLoader width={38} height={38} borderRadius={11} />
      <SkeletonLoader width={150} height={22} borderRadius={8} />
      <SkeletonLoader width={96} height={34} borderRadius={10} />
    </View>

    <SkeletonLoader
      width="100%"
      height={42}
      borderRadius={12}
      style={styles.mb16}
    />

    {Array.from({ length: count }).map((_, idx) => (
      <CardShell key={idx} style={styles.compactCard}>
        <View style={styles.rowBetween}>
          <SkeletonLoader width={84} height={20} borderRadius={8} />
          <SkeletonLoader width={64} height={12} borderRadius={5} />
        </View>
        <SkeletonLoader
          width="76%"
          height={16}
          borderRadius={6}
          style={styles.mt12}
        />
        <SkeletonLoader
          width="92%"
          height={12}
          borderRadius={5}
          style={styles.mt8}
        />
      </CardShell>
    ))}
  </View>
);

export const SupportMessagesSkeleton = () => (
  <View style={styles.msgContainer}>
    {[
      { align: 'flex-start', width: '68%', h: 48 },
      { align: 'flex-end', width: '58%', h: 44 },
      { align: 'flex-start', width: '76%', h: 62 },
      { align: 'flex-end', width: '50%', h: 40 },
    ].map((item, idx) => (
      <View key={idx} style={[{ alignSelf: item.align, width: item.width }, styles.mb12]}>
        <SkeletonLoader width="100%" height={item.h} borderRadius={14} />
      </View>
    ))}
  </View>
);

const styles = StyleSheet.create({
  fullPad: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 30,
    flexGrow: 1,
  },
  listPad: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 110,
  },
  listPadCompact: {
    paddingTop: 4,
    paddingBottom: 30,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  compactCard: {
    padding: 14,
    borderRadius: 14,
    marginBottom: 12,
  },
  notifCard: {
    padding: 13,
    borderRadius: 14,
    marginBottom: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowGap10: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowGap12: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  stripBox: {
    borderRadius: 12,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  optionBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  msgContainer: {
    paddingVertical: 12,
    paddingHorizontal: 4,
  },
  mt6: { marginTop: 6 },
  mt8: { marginTop: 8 },
  mt12: { marginTop: 12 },
  mt14: { marginTop: 14 },
  mt20: { marginTop: 20 },
  mv12: { marginVertical: 12 },
  mb12: { marginBottom: 12 },
  mb14: { marginBottom: 14 },
  mb16: { marginBottom: 16 },
  mtAuto: { marginTop: 'auto', paddingBottom: 8 },
});
