import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  Image,
  Alert
} from 'react-native';
import { auth, db } from '../config/firebaseConfig';
import { ref, onValue, update } from 'firebase/database';

export default function SalaScreen({ route }) {
  const { salaId } = route.params;
  const [sala, setSala] = useState(null);
  const [usuario, setUsuario] = useState(null);
  const [turno, setTurno] = useState(null);
  const [resultado, setResultado] = useState(null);
  const [ativoMeu, setAtivoMeu] = useState(null);
  const [ativoAdversario, setAtivoAdversario] = useState(null);

  useEffect(() => {
    const user = auth.currentUser;
    if (user) setUsuario(user);
  }, []);

  useEffect(() => {
    const salaRef = ref(db, `salas/${salaId}`);
    onValue(salaRef, (snapshot) => {
      const dados = snapshot.val();
      if (dados) {
        setSala(dados);
        setTurno(dados.turno);
        setResultado(dados.resultado || null);
      }
    });

    const ativosRef = ref(db, `salas/${salaId}/ativos`);
    onValue(ativosRef, (snapshot) => {
      const dados = snapshot.val();
      if (dados && usuario) {
        setAtivoMeu(dados[usuario.uid] || null);
        const adversarioId = Object.keys(dados).find((id) => id !== usuario.uid);
        setAtivoAdversario(dados[adversarioId] || null);
      }
    });
  }, [salaId, usuario]);

  const selecionarPokemon = async (poke) => {
    if (!usuario) return;
    const pokeComStats = {
      ...poke,
      vida: poke.vida || 100,
      ataque: poke.ataque || 30,
      defesa: poke.defesa || 10
    };
    await update(ref(db, `salas/${salaId}/ativos`), {
      [usuario.uid]: pokeComStats
    });
  };

  if (!sala || !usuario) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Carregando sala...</Text>
      </View>
    );
  }

  const meuId = usuario.uid;
  const adversarioId = Object.keys(sala.jogadores).find((id) => id !== meuId);
  const souMeuTurno = turno === meuId;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Sala de Batalha</Text>
      <Text style={styles.subtitle}>Você: {sala.jogadores[meuId].nome}</Text>
      <Text style={styles.subtitle}>Adversário: {sala.jogadores[adversarioId].nome}</Text>
      <Text style={styles.turno}>Turno: {souMeuTurno ? 'Seu' : 'Do adversário'}</Text>

      {resultado && <Text style={styles.resultado}>{resultado}</Text>}

      <Text style={styles.deckTitle}>Seu Deck (clique para selecionar):</Text>
      <FlatList
        data={sala.jogadores[meuId].deck}
        keyExtractor={(item) => item.nome}
        horizontal
        renderItem={({ item }) => (
          <TouchableOpacity onPress={() => selecionarPokemon(item)}>
            <View style={styles.card}>
              <Text style={styles.poke}>{item.nome.toUpperCase()}</Text>
              <Text>Vida: {item.vida || 100}</Text>
            </View>
          </TouchableOpacity>
        )}
      />

      <Text style={styles.deckTitle}>Pokémon Ativo Seu:</Text>
      {ativoMeu ? (
        <View style={styles.ativoCard}>
          <Text style={styles.poke}>{ativoMeu.nome.toUpperCase()}</Text>
          <Image source={{ uri: ativoMeu.imagem }} style={styles.image} />
          <Text>Tipo: {ativoMeu.tipos.join(' / ')}</Text>
          <Text>Vida: {ativoMeu.vida}</Text>
          <Text>Ataque: {ativoMeu.ataque}</Text>
          <Text>Defesa: {ativoMeu.defesa}</Text>
        </View>
      ) : (
        <Text style={styles.empty}>Selecione um Pokémon para ativar.</Text>
      )}

      <Text style={styles.deckTitle}>Pokémon Ativo Adversário:</Text>
      {ativoAdversario ? (
        <View style={styles.ativoCard}>
          <Text style={styles.poke}>{ativoAdversario.nome.toUpperCase()}</Text>
          <Image source={{ uri: ativoAdversario.imagem }} style={styles.image} />
          <Text>Tipo: {ativoAdversario.tipos.join(' / ')}</Text>
          <Text>Vida: {ativoAdversario.vida}</Text>
          <Text>Ataque: {ativoAdversario.ataque}</Text>
          <Text>Defesa: {ativoAdversario.defesa}</Text>
        </View>
      ) : (
        <Text style={styles.empty}>Aguardando adversário selecionar.</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#fff' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
  subtitle: { fontSize: 16, textAlign: 'center', marginBottom: 5 },
  turno: { fontSize: 16, textAlign: 'center', marginBottom: 10 },
  resultado: { fontSize: 20, color: 'green', textAlign: 'center', marginVertical: 10 },
  deckTitle: { fontSize: 16, fontWeight: 'bold', marginTop: 10 },
  card: {
    backgroundColor: '#eee',
    padding: 10,
    marginRight: 10,
    borderRadius: 8,
    alignItems: 'center'
  },
  poke: { fontWeight: 'bold', marginBottom: 5 },
  image: { width: 80, height: 80, marginVertical: 5 },
  ativoCard: {
    backgroundColor: '#f0f0f0',
    padding: 10,
    marginVertical: 10,
    borderRadius: 10,
    alignItems: 'center'
  },
  empty: { textAlign: 'center', marginTop: 10, fontSize: 14 }
});
