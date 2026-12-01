import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BottomTabBar, TabKey } from '../components/BottomTabBar';
import { Button } from '../components/Button';
import { FilterChip } from '../components/FilterChip';
import { PenaltyNoticeModal } from '../components/PenaltyNoticeModal';
import { PetCard } from '../components/PetCard';
import { SearchBar } from '../components/SearchBar';
import { SearchFilters, SearchModal } from '../components/SearchModal';
import { Skeleton } from '../components/Skeleton';
import { UserHeader } from '../components/UserHeader';
import { theme } from '../constants/theme';
import { usePets } from '../context/PetsContext';
import { useSession } from '../context/SessionContext';
import { getErrorStatus, isRequestError } from '../services/auth';
import { CareProviderType, searchCareProviders } from '../services/careProviders';
import { getProviderPicture, HostSearch, searchHosts } from '../services/hosts';
import {
  careProviderToOffer,
  HomeOffer,
  hostToOffer,
  offersWithoutImage,
  withPictures,
} from '../utils/homeOffers';
import { HOME_LIST_SIZE, popularHosts } from '../utils/popularHosts';
import { toSearchParams } from '../utils/searchParams';
import { reservationsTabPath } from '../utils/reservationsTab';

// PROVISÓRIO: a busca de cuidadores exige cidade e o app ainda não sabe a do Tutor.
// Os Pet Sitters e Pet Walkers de teste foram cadastrados em São Paulo
const CARE_CITY = 'São Paulo';

// Cada filtro tem o título da seção, o texto da lista vazia e, nos cuidadores, o tipo da busca.
// Sem a localização do Tutor, a lista de hotéis não é "próxima": são as ofertas disponíveis
type HomeFilter = {
  label: string;
  title: string;
  emptyTitle: string;
  careType: CareProviderType | null;
};

const FILTERS: HomeFilter[] = [
  {
    label: 'Pet-Hotel',
    title: 'Pet-Hotéis disponíveis',
    emptyTitle: 'Nenhuma hospedagem disponível',
    careType: null,
  },
  {
    label: 'Pet-Sitter',
    title: `Pet-Sitters em ${CARE_CITY}`,
    emptyTitle: `Nenhum Pet-Sitter em ${CARE_CITY}`,
    careType: 'pet_sitter',
  },
  {
    label: 'Pet-Walker',
    title: `Pet-Walkers em ${CARE_CITY}`,
    emptyTitle: `Nenhum Pet-Walker em ${CARE_CITY}`,
    careType: 'pet_walker',
  },
];

type HomeLists = {
  offers: HomeOffer[];
  // Só os hotéis têm nota; nos cuidadores esta lista fica vazia e a seção some
  popular: HomeOffer[];
};

// Hotéis em /hosts/search; Pet Sitter e Pet Walker em /providers/search
async function loadOffers(filter: HomeFilter): Promise<HomeLists> {
  if (filter.careType) {
    const found = await searchCareProviders({ providerType: filter.careType, city: CARE_CITY });
    return { offers: found.items.slice(0, HOME_LIST_SIZE).map(careProviderToOffer), popular: [] };
  }
  const found = await searchHosts(ALL_HOSTS);
  return {
    offers: found.items.slice(0, HOME_LIST_SIZE).map(hostToOffer),
    popular: popularHosts(found.items).map(hostToOffer),
  };
}

// Busca sem filtro nenhum: a API devolve as ofertas, da menor diária para a maior
const ALL_HOSTS: HostSearch = {
  city: '',
  checkIn: null,
  checkOut: null,
  petId: null,
  services: [],
  sizes: [],
  maxPrice: null,
  amenities: [],
};

// Mensagem para cada falha da busca da Home
export function homeErrorMessage(error: unknown): string {
  if (isRequestError(error) && getErrorStatus(error) === null) {
    return 'Não foi possível conectar. Verifique sua internet e tente de novo.';
  }
  return 'Não foi possível carregar as opções. Tente de novo.';
}

export default function HomeScreen() {
  const { currentUser, logout } = useSession();
  const { pets, loading: petsLoading } = usePets();
  // O perfil vem do /me após o login ou o cadastro. O parâmetro continua como fallback dos fluxos antigos.
  // Sem usuário (ex.: no instante do logout) o nome fica vazio: nunca mostra um nome de exemplo
  const { nome } = useLocalSearchParams<{ nome?: string }>();
  const userName = currentUser?.user?.name?.split(' ')[0] || nome || '';
  const { width } = useWindowDimensions();
  const [activeFilter, setActiveFilter] = useState('Pet-Hotel');
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [searchOpen, setSearchOpen] = useState(false);
  // null = ainda carregando
  const [lists, setLists] = useState<HomeLists | null>(null);
  const [listsError, setListsError] = useState('');
  // Aumentar este número refaz a busca (botão "Tentar de novo")
  const [attempt, setAttempt] = useState(0);

  const filter = FILTERS.find((item) => item.label === activeFilter) ?? FILTERS[0];

  // Carrega as ofertas reais ao abrir a Home, ao trocar de filtro e a cada "Tentar de novo".
  // "active" descarta a resposta de um filtro que já foi trocado
  useEffect(() => {
    let active = true;
    setLists(null);
    setListsError('');
    loadOffers(filter)
      .then((found) => {
        if (active) {
          setLists(found);
        }
      })
      .catch((searchError) => {
        if (active) {
          setListsError(homeErrorMessage(searchError));
        }
      });
    return () => {
      active = false;
    };
  }, [filter, attempt]);

  // Fotos que a busca não mandou, por id do prestador. Vêm do detalhe de cada um
  const [pictures, setPictures] = useState<Record<string, string>>({});

  // Depois de carregar as listas, busca a foto dos cards que vieram sem.
  // Uma falha aqui não atrapalha a Home: o card só continua com o fundo neutro
  useEffect(() => {
    if (!lists) {
      return;
    }
    let active = true;
    const missing = offersWithoutImage([...lists.offers, ...lists.popular]).filter(
      (offer) => !pictures[offer.providerId],
    );
    Promise.allSettled(
      missing.map(async (offer) => ({
        id: offer.providerId,
        picture: await getProviderPicture(offer.providerId, offer.kind),
      })),
    ).then((results) => {
      if (!active) {
        return;
      }
      const found: Record<string, string> = {};
      for (const result of results) {
        if (result.status === 'fulfilled' && result.value.picture) {
          found[result.value.id] = result.value.picture;
        }
      }
      if (Object.keys(found).length > 0) {
        setPictures((current) => ({ ...current, ...found }));
      }
    });
    return () => {
      active = false;
    };
    // pictures fica de fora de propósito: ele só cresce e não deve refazer a busca
  }, [lists]);

  const offers = lists ? withPictures(lists.offers, pictures) : [];
  const popular = lists ? withPictures(lists.popular, pictures) : [];

  // "Buscar" leva aos resultados com os filtros escolhidos no modal
  function handleSearch(filters: SearchFilters) {
    router.push({ pathname: '/resultados', params: toSearchParams(filters) });
  }



  // A aba Buscar abre a busca por cima da Home, sem trocar a aba ativa
  function handleChangeTab(key: TabKey) {
    if (key === 'buscar') {
      setSearchOpen(true);
      return;
    }
    if (key === 'reservas') {
      void reservationsTabPath().then((path) => router.push(path));
      return;
    }
    if (key === 'perfil') {
      router.push('/perfil');
      return;
    }
    setActiveTab(key);
  }

  // Largura dos cards proporcional a tela, como na referencia
  async function handleLogout() {
    await logout();
    router.replace('/');
  }

  const nearbyCardWidth = width * 0.68;
  const popularCardWidth = width * 0.36;

  const petSummaries = pets.map((pet) => ({ id: pet.id, imageUri: null, name: pet.name }));

  // Abre o detalhe quando o app tem tela para aquele tipo de oferta
  function openOffer(offer: HomeOffer) {
    if (offer.detailPath) {
      router.push(offer.detailPath);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <UserHeader
          // O /me ainda não manda foto nem cidade do Tutor
          avatarUri={null}
          city={null}
          name={userName}
          onLogout={handleLogout}
          onNotifications={() => router.push({ pathname: '/notificacoes', params: { role: 'tutor' } })}
        />

        {currentUser && !currentUser.permissions.canContract ? (
          <View accessibilityLiveRegion="polite" style={styles.profileNotice}>
            <Text style={styles.profileNoticeTitle}>Perfil incompleto</Text>
            <Text style={styles.profileNoticeText}>
              Complete seu perfil para contratar um serviço.
            </Text>
          </View>
        ) : null}

        {/* Na Home a busca só abre o modal; a digitação acontece dentro dele */}
        <TouchableOpacity
          accessibilityLabel="Abrir busca"
          accessibilityRole="button"
          onPress={() => setSearchOpen(true)}
        >
          <View style={styles.searchPreview}>
            <SearchBar
              onChangeText={() => {}}
              placeholder="Endereço, cidade ou proximidade"
              value=""
            />
          </View>
        </TouchableOpacity>

        <View style={styles.filters}>
          {FILTERS.map((filter) => (
            <FilterChip
              key={filter.label}
              active={filter.label === activeFilter}
              label={filter.label}
              onPress={() => setActiveFilter(filter.label)}
            />
          ))}
        </View>

        <Text style={styles.sectionTitle}>{filter.title}</Text>

        {listsError ? (
          <View style={styles.status}>
            <Text accessibilityRole="header" style={styles.statusTitle}>
              Algo deu errado
            </Text>
            <Text style={styles.statusText}>{listsError}</Text>
            <Button onPress={() => setAttempt(attempt + 1)} title="Tentar de novo" />
          </View>
        ) : lists === null ? (
          <View accessibilityLabel="Carregando opções" style={styles.skeletonRow}>
            <Skeleton height={nearbyCardWidth * 0.9} radius={theme.radius.card} width={nearbyCardWidth} />
            <Skeleton height={nearbyCardWidth * 0.9} radius={theme.radius.card} width={nearbyCardWidth} />
          </View>
        ) : lists.offers.length === 0 ? (
          <View style={styles.status}>
            <Text accessibilityRole="header" style={styles.statusTitle}>
              {filter.emptyTitle}
            </Text>
            <Text style={styles.statusText}>Volte mais tarde para ver novas opções.</Text>
          </View>
        ) : (
          <>
            <FlatList
              contentContainerStyle={styles.rowContent}
              data={offers}
              horizontal
              keyExtractor={(offer) => offer.key}
              renderItem={({ item }) => (
                <PetCard
                  imageUri={item.imageUri}
                  location={item.location}
                  name={item.name}
                  onPress={item.detailPath ? () => openOffer(item) : undefined}
                  price={item.price}
                  priceUnit={item.priceUnit}
                  rating={item.rating}
                  size="large"
                  width={nearbyCardWidth}
                />
              )}
              showsHorizontalScrollIndicator={false}
              style={styles.row}
            />

            {lists.popular.length > 0 ? (
              <>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionHeaderTitle}>Mais populares</Text>
                  <TouchableOpacity>
                    <Text style={styles.seeMore}>ver mais</Text>
                  </TouchableOpacity>
                </View>
                <FlatList
                  contentContainerStyle={styles.rowContent}
                  data={popular}
                  horizontal
                  keyExtractor={(offer) => offer.key}
                  renderItem={({ item }) => (
                    <PetCard
                      imageUri={item.imageUri}
                      location={item.location}
                      name={item.name}
                      onPress={item.detailPath ? () => openOffer(item) : undefined}
                      price={item.price}
                      priceUnit={item.priceUnit}
                      rating={item.rating}
                      size="small"
                      width={popularCardWidth}
                    />
                  )}
                  showsHorizontalScrollIndicator={false}
                  style={styles.row}
                />
              </>
            ) : null}
          </>
        )}
      </ScrollView>

      <View style={styles.tabBarWrapper}>
        <BottomTabBar activeTab={activeTab} onChangeTab={handleChangeTab} />
      </View>

      <SearchModal
        onAddPet={() => {
          setSearchOpen(false);
          router.push('/pets/cadastro');
        }}
        onClose={() => setSearchOpen(false)}
        onSearch={handleSearch}
        pets={petSummaries}
        petsLoading={petsLoading}
        visible={searchOpen}
      />
      {/* Advertência ou suspensão encerrada sem ciência aparece por cima da Home (#417) */}
      <PenaltyNoticeModal />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    backgroundColor: theme.colors.background,
    flex: 1,
  },
  content: {
    paddingBottom: theme.spacing.tabBar + theme.spacing.page * 2,
    paddingHorizontal: theme.spacing.page,
    paddingTop: theme.spacing.large,
  },
  profileNotice: {
    backgroundColor: theme.colors.selectedTint,
    borderRadius: theme.radius.card,
    marginTop: theme.spacing.section,
    padding: theme.spacing.medium,
  },
  profileNoticeTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.body,
  },
  profileNoticeText: {
    color: theme.colors.subtitle,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.caption,
    marginTop: theme.spacing.tiny,
  },
  // O campo é só uma prévia: o toque vai para o botão em volta
  searchPreview: {
    pointerEvents: 'none',
  },
  filters: {
    flexDirection: 'row',
    gap: theme.spacing.medium,
    marginTop: theme.spacing.section,
  },
  sectionTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
    marginTop: theme.spacing.page,
  },
  // Vem logo depois de uma lista, que ja tem espaco embaixo para a sombra
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: theme.spacing.small,
  },
  sectionHeaderTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.sectionTitle,
  },
  seeMore: {
    color: theme.colors.button,
    fontFamily: theme.fonts.bold,
    fontSize: theme.typography.body,
  },
  // A lista horizontal ocupa a largura toda da tela, como no print.
  // O padding interno deixa espaco para a sombra dos cards nao ser cortada.
  row: {
    marginHorizontal: -theme.spacing.page,
  },
  rowContent: {
    gap: theme.spacing.medium,
    paddingBottom: theme.spacing.section,
    paddingHorizontal: theme.spacing.page,
    paddingTop: theme.spacing.medium,
  },
  // Carregando: dois blocos no lugar dos cards, cortados na borda da tela
  skeletonRow: {
    flexDirection: 'row',
    gap: theme.spacing.medium,
    marginTop: theme.spacing.medium,
    overflow: 'hidden',
  },
  // Erro ou lista vazia
  status: {
    alignItems: 'stretch',
    marginTop: theme.spacing.page,
  },
  statusTitle: {
    color: theme.colors.title,
    fontFamily: theme.fonts.semiBold,
    fontSize: theme.typography.filterTitle,
    textAlign: 'center',
  },
  statusText: {
    color: theme.colors.text,
    fontFamily: theme.fonts.regular,
    fontSize: theme.typography.body,
    marginBottom: theme.spacing.medium,
    marginTop: theme.spacing.small,
    textAlign: 'center',
  },
  tabBarWrapper: {
    bottom: theme.spacing.large,
    left: theme.spacing.page,
    position: 'absolute',
    right: theme.spacing.page,
  },
});
