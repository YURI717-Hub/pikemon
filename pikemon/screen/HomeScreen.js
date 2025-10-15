import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  Alert
} from 'react-native';
import axios from 'axios';
import { auth, db } from '../config/firebaseConfig';
import { signOut } from 'firebase/auth';
import { ref, set, get } from 'firebase/database';

const tipoCores = {
  normal: '#A8A77A',
  fire: '#EE8130',
  water: '#6390F0',
  electric: '#F7D02C',
  grass: '#7AC74C',
  ice: '#96D9D6',
  fighting: '#C22E28',
  poison: '#A33EA1',
  ground: '#E2BF65',
  flying: '#A98FF3',
  psychic: '#F95587',
  bug: '#A6B91A',
  rock: '#B6A136',
  ghost: '#735797',
  dragon: '#6F35FC',
  dark: '#705746',
  steel: '#B7B7CE',
  fairy: '#D685AD'
};

export default function HomeScreen({ navigation }) {
  const [pokemons, setPokemons] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [usuarioLogado, setUsuarioLogado] = useState(null);
  const [quantidade, setQuantidade] = useState(30); // começa com 30

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged((user) => {
      setUsuarioLogado(user);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    const buscarPokemons = async () => {
      setCarregando(true);
      try {
        const res = await axios.get(`https://pokeapi.co/api/v2/pokemon?limit=${quantidade}`);
        const lista = res.data.results;

        const detalhes = await Promise.all(
          lista.map(async (p) => {
            try {
              const info = await axios.get(p.url);
              return {
                nome: info.data.name,
                imagem: info.data.sprites.front_default || 'https://via.placeholder.com/100',
                tipos: info.data.types.map(t => t.type.name)
              };
            } catch (e) {
              return null;
            }
          })
        );

        setPokemons(detalhes.filter(Boolean));
        setCarregando(false);
      } catch (error) {
        console.error('Erro ao buscar Pokémon:', error);
        setCarregando(false);
      }
    };

    buscarPokemons();
  }, [quantidade]);

  const adicionarAoDeck = async (pokemon) => {
    if (!usuarioLogado) {
      Alert.alert('Atenção', 'Você precisa estar logado para adicionar ao deck.');
      return;
    }

    const deckRef = ref(db, `decks/${usuarioLogado.uid}`);

    try {
      const snapshot = await get(deckRef);
      const dados = snapshot.val();
      const quantidadeAtual = dados ? Object.keys(dados).length : 0;

      if (quantidadeAtual >= 6) {
        Alert.alert('Limite atingido', 'Você só pode ter até 6 Pokémon no deck.');
        return;
      }

      const pokemonComUsuario = {
        ...pokemon,
        usuarioId: usuarioLogado.uid
      };

      await set(ref(db, `decks/${usuarioLogado.uid}/${pokemon.nome}`), pokemonComUsuario);
      Alert.alert('Sucesso', `${pokemon.nome.toUpperCase()} adicionado ao deck!`);
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível adicionar ao deck.');
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      Alert.alert('Logout', 'Você saiu da conta.');
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível sair.');
    }
  };

  const carregarMais = () => {
    setQuantidade((prev) => prev + 30);
  };

  return (
    <View style={styles.container}>
      <View style={styles.topButtons}>
        {usuarioLogado ? (
          <>
            <TouchableOpacity style={styles.topButton} onPress={() => navigation.navigate('Deck')}>
              <Text style={styles.topButtonText}>Ver Deck</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.topButton} onPress={logout}>
              <Text style={styles.topButtonText}>Logout</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <TouchableOpacity style={styles.topButton} onPress={() => navigation.navigate('Cadastro')}>
              <Text style={styles.topButtonText}>Cadastrar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.topButton} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.topButtonText}>Login</Text>
            </TouchableOpacity>
          </>
        )}
        <TouchableOpacity style={styles.topButton} onPress={carregarMais}>
          <Text style={styles.topButtonText}>Mais</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>Pokémon disponíveis</Text>

      {carregando ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#ff0000" />
          <Text>Carregando Pokémon...</Text>
        </View>
      ) : (
        <FlatList
          data={pokemons}
          keyExtractor={(item) => item.nome}
          numColumns={3}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => {
            const cor = tipoCores[item.tipos[0]] || '#ccc';

            return (
              <View style={[styles.card, { backgroundColor: cor }]}>
                <Image source={{ uri: item.imagem }} style={styles.image} />
                <Text style={styles.name}>{item.nome.toUpperCase()}</Text>
                <Text style={styles.type}>Tipo: {item.tipos.join(' / ')}</Text>
                <TouchableOpacity style={styles.deckButton} onPress={() => adicionarAoDeck(item)}>
                  <Text style={styles.deckButtonText}>Adicionar ao Deck</Text>
                </TouchableOpacity>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 20, backgroundColor: '#fff' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  topButtons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', marginBottom: 10 },
  topButton: { backgroundColor: '#333', padding: 10, borderRadius: 8, marginBottom: 5 },
  topButtonText: { color: '#fff', fontWeight: 'bold' },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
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
  name: { fontSize: 14, marginTop: 5, textAlign: 'center', color: '#fff' },
  type: { fontSize: 12, color: '#fff', textAlign: 'center' },
  deckButton: {
    marginTop: 8,
    backgroundColor: '#00000055',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6
  },
  deckButtonText: { color: '#fff', fontSize: 12 }
});
