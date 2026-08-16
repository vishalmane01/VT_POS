import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { StatusBar } from 'expo-status-bar';

export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Samarth POS Owner App</Text>
        <Text style={styles.headerSubtitle}>Real-time Hardware & Construction Shop Monitor</Text>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardLabel}>Today's Total Sales</Text>
          <Text style={styles.cardValue}>₹1,48,500</Text>
          <Text style={styles.cardSub}>12 Bills Completed</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Contractor Credit Balance</Text>
          <Text style={styles.cardValue}>₹45,000</Text>
          <Text style={styles.cardSub}>Raj Builders & Developers</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardLabel}>Low Stock Alert</Text>
          <Text style={styles.cardValue}>1 Item Low</Text>
          <Text style={styles.cardSub}>Bosch 13mm Impact Drill</Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#020617',
    paddingTop: 50,
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#f97316',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 2,
  },
  content: {
    padding: 20,
  },
  card: {
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  cardLabel: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  cardValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f8fafc',
    marginVertical: 4,
  },
  cardSub: {
    fontSize: 12,
    color: '#38bdf8',
  },
});
