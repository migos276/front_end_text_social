import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Search as SearchIcon, Users } from "lucide-react-native";
import PostCard from "../components/PostCard";
import { postService, userService } from "../services";
import { BORDER_RADIUS, COLORS, SPACING } from "../theme";

const SearchScreen = ({ navigation }) => {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setUsers([]);
      setPosts([]);
      setLoading(false);
      setError("");
      return undefined;
    }

    let isCancelled = false;
    setLoading(true);
    setError("");

    const timeoutId = setTimeout(async () => {
      try {
        const [userResults, postResults] = await Promise.all([
          userService.searchUsers(trimmedQuery),
          postService.searchPosts(trimmedQuery),
        ]);

        if (isCancelled) {
          return;
        }

        setUsers(userResults);
        setPosts(postResults);
      } catch (searchError) {
        if (!isCancelled) {
          setError(
            searchError instanceof Error
              ? searchError.message
              : "Impossible d'effectuer la recherche.",
          );
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      isCancelled = true;
      clearTimeout(timeoutId);
    };
  }, [query]);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={styles.header}>
        <Text style={styles.title}>Recherche</Text>
        <Text style={styles.subtitle}>
          Trouve rapidement des profils et des ecrits.
        </Text>
      </View>

      <View style={styles.searchBar}>
        <SearchIcon color={COLORS.textSecondary} size={18} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Rechercher un pseudo ou un texte"
          placeholderTextColor={COLORS.textSecondary}
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        {!query.trim() ? (
          <View style={styles.emptyState}>
            <Users color={COLORS.textSecondary} size={32} />
            <Text style={styles.emptyTitle}>Lance une recherche</Text>
            <Text style={styles.emptyText}>
              Cherche un utilisateur, un genre ou un extrait de post.
            </Text>
          </View>
        ) : null}

        {loading ? (
          <View style={styles.loadingRow}>
            <ActivityIndicator color={COLORS.text} />
            <Text style={styles.loadingText}>Recherche en cours...</Text>
          </View>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {query.trim() && !loading ? (
          <>
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Utilisateurs</Text>
              {users.length ? (
                users.map((user) => (
                  <TouchableOpacity
                    key={user.id}
                    style={styles.userCard}
                    activeOpacity={0.85}
                    onPress={() =>
                      navigation.navigate("UserProfile", {
                        username: user.username,
                      })
                    }
                  >
                    <Image
                      source={{
                        uri:
                          user.avatar ||
                          `https://ui-avatars.com/api/?name=${user.username || "User"}&background=random`,
                      }}
                      style={styles.avatar}
                    />
                    <View style={styles.userInfo}>
                      <Text style={styles.username}>{user.username}</Text>
                      <Text style={styles.handle}>@{user.username}</Text>
                      <Text style={styles.bio} numberOfLines={2}>
                        {user.bio || "Aucune bio pour le moment."}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.sectionEmpty}>Aucun utilisateur trouve.</Text>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Posts</Text>
              {posts.length ? (
                posts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    onPress={() =>
                      navigation.navigate("ImmersiveReader", {
                        posts,
                        initialIndex: posts.findIndex((item) => item.id === post.id),
                      })
                    }
                    onAuthorPress={() =>
                      navigation.navigate("UserProfile", {
                        username: post.author_username,
                      })
                    }
                    onLikePress={() => null}
                    onCommentPress={() =>
                      navigation.navigate("Comments", { postId: post.id })
                    }
                    onBookmarkPress={() => null}
                    onSharePress={() => null}
                  />
                ))
              ) : (
                <Text style={styles.sectionEmpty}>Aucun post trouve.</Text>
              )}
            </View>
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  title: {
    color: COLORS.text,
    fontSize: 28,
    fontWeight: "700",
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginTop: SPACING.xs,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: SPACING.md,
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  searchInput: {
    flex: 1,
    color: COLORS.text,
    paddingVertical: SPACING.md,
    paddingLeft: SPACING.sm,
  },
  content: {
    paddingVertical: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  emptyState: {
    marginHorizontal: SPACING.md,
    marginTop: SPACING.xl,
    padding: SPACING.xl,
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "700",
    marginTop: SPACING.md,
  },
  emptyText: {
    color: COLORS.textSecondary,
    textAlign: "center",
    marginTop: SPACING.sm,
    lineHeight: 20,
  },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.lg,
  },
  loadingText: {
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  errorText: {
    color: COLORS.error,
    paddingHorizontal: SPACING.md,
    marginTop: SPACING.md,
  },
  section: {
    marginTop: SPACING.lg,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: "700",
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionEmpty: {
    color: COLORS.textSecondary,
    paddingHorizontal: SPACING.md,
  },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.surfaceLight,
  },
  userInfo: {
    flex: 1,
    marginLeft: SPACING.md,
  },
  username: {
    color: COLORS.text,
    fontSize: 16,
    fontWeight: "700",
  },
  handle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  bio: {
    color: COLORS.text,
    fontSize: 13,
    marginTop: SPACING.xs,
    lineHeight: 18,
  },
});

export default SearchScreen;
