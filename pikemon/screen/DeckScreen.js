import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, Image, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { auth, db } from '../config/firebaseConfig';
import { ref, onValue, remove, set, push } from 'firebase/database';

export default function DeckScreen({ navigation }) {
  const [deck, setDeck] = useState([]);
  const [usuario, setUsuario] = useState(null);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;
    setUsuario(user);

    const deckRef = ref(db, `decks/${user.uid}`);
    onValue(deckRef, (snapshot) => {
      const dados = snapshot.val();
      if (dados) {
        const lista = Object.values(dados);
        setDeck(lista);
      } else {
        setDeck([]);
      }
    });
  }, []);

  const removerDoDeck = async (nome) => {
    if (!usuario) return;
    try {
      await remove(ref(db, `decks/${usuario.uid}/${nome}`));
      Alert.alert('Removido', `${nome.toUpperCase()} foi removido do deck.`);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível remover do deck.');
    }
  };

  const entrarNoLobby = async () => {
    if (!usuario || deck.length === 0) {
      Alert.alert('Atenção', 'Você precisa estar logado e ter Pokémon no deck.');
      return;
    }

    const lobbyRef = ref(db, 'lobby');
    const novoJogador = {
      uid: usuario.uid,
      nome: usuario.email,
      deck: deck
    };

    try {
      await set(ref(db, `lobby/${usuario.uid}`), novoJogador);

      onValue(lobbyRef, async (snapshot) => {
        const jogadores = snapshot.val();
        const ids = jogadores ? Object.keys(jogadores) : [];

        if (ids.length >= 2) {
          const [j1, j2] = ids.slice(0, 2);
          const salaRef = push(ref(db, 'salas'));
          await set(salaRef, {
            jogadores: {
              [j1]: jogadores[j1],
              [j2]: jogadores[j2]
            },
            status: 'pronto'
          });

          await remove(ref(db, `lobby/${j1}`));
          await remove(ref(db, `lobby/${j2}`));

          navigation.navigate('Sala', { salaId: salaRef.key });
        }
      });
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível entrar no lobby.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Meu Deck</Text>

      {deck.length === 0 ? (
        <Text style={styles.empty}>Nenhum Pokémon no deck ainda.</Text>
      ) : (
        <>
          <FlatList
            data={deck}
            keyExtractor={(item) => item.nome}
            numColumns={3}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={[styles.card, { backgroundColor: '#eee' }]}>
                <Image source={{ uri: item.imagem }} style={styles.image} />
                <Text style={styles.name}>{item.nome.toUpperCase()}</Text>
                <Text style={styles.type}>Tipo: {item.tipos.join(' / ')}</Text>
                <TouchableOpacity
                  style={styles.removeButton}
                  onPress={() => removerDoDeck(item.nome)}
                >
                  <Text style={styles.removeButtonText}>Remover do Deck</Text>
                </TouchableOpacity>
              </View>
            )}
          />
          <TouchableOpacity style={styles.lobbyButton} onPress={entrarNoLobby}>
            <Text style={styles.lobbyButtonText}>Ir para Batalha</Text>
          </TouchableOpacity>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 20, backgroundColor: '#fff' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  empty: { textAlign: 'center', marginTop: 20, fontSize: 16 },
  list: { paddingHorizontal: 10 },
  card: {
    flex: 1,
    margin: 5,
    padding: 10,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '32%'
  },
  image: { width: 80, height: 80 },
  name: { fontSize: 14, marginTop: 5, textAlign: 'center' },
  type: { fontSize: 12, color: '#333', textAlign: 'center' },
  removeButton: {
    marginTop: 8,
    backgroundColor: '#ff4444',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6
  },
  removeButtonText: { color: '#fff', fontSize: 12 },
  lobbyButton: {
    marginTop: 20,
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    marginHorizontal: 20,
    alignItems: 'center'
  },
  lobbyButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
