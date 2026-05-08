import React, { useEffect, useState } from 'react';
import {
  Alert,
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  FlatList,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronLeft, Camera, Grid, Heart, List, LogOut, Music2, Save, Trash2, X } from 'lucide-react-native';
import { COLORS, SPACING, BORDER_RADIUS } from '../theme';
import { postService, userService } from '../services';
import { useAuth } from '../context/AuthContext';
import { emitPostDeleted, subscribeToPostCreated, subscribeToPostDeleted } from '../utils/postEvents';

const ProfileScreen = ({ navigation, route }) => {
  const { user, logout, refreshUser, setUser } = useAuth();
  const viewedUsername = route?.params?.username || user?.username;
  const isOwnProfile = viewedUsername === user?.username;

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [followLoading, setFollowLoading] = useState(false);
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [deletingPostId, setDeletingPostId] = useState(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    username: '',
    email: '',
    bio: '',
  });
  const [error, setError] = useState('');

  const fetchProfileData = async () => {
    if (!viewedUsername) {
      setLoading(false);
      return;
    }

    try {
      setError('');
      const [profileData, postsData] = await Promise.all([
        userService.getProfile(viewedUsername),
        userService.getUserPosts(viewedUsername),
      ]);

      setProfile(profileData);
      setPosts(postsData);
      setProfileForm({
        username: profileData?.username || '',
        email: profileData?.email || '',
        bio: profileData?.bio || '',
      });
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : 'Erreur de chargement du profil');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    fetchProfileData();
  }, [viewedUsername]);

  useEffect(() => {
    const subscription = subscribeToPostCreated((createdPost) => {
      if (createdPost?.author_username !== viewedUsername) {
        return;
      }

      let alreadyExists = false;
      setPosts((currentPosts) => {
        alreadyExists = currentPosts.some((post) => post.id === createdPost.id);
        const filteredPosts = currentPosts.filter((post) => post.id !== createdPost.id);
        return [createdPost, ...filteredPosts];
      });

      setProfile((currentProfile) => {
        if (!currentProfile || alreadyExists) {
          return currentProfile;
        }

        return {
          ...currentProfile,
          posts_count: (currentProfile.posts_count || 0) + 1,
        };
      });
    });

    return () => subscription.remove();
  }, [viewedUsername]);

  useEffect(() => {
    const subscription = subscribeToPostDeleted(({ postId }) => {
      let removedPost = null;

      setPosts((currentPosts) => {
        removedPost = currentPosts.find((post) => post.id === postId);
        return currentPosts.filter((post) => post.id !== postId);
      });

      if (!removedPost) {
        return;
      }

      setProfile((currentProfile) => {
        if (!currentProfile) {
          return currentProfile;
        }

        return {
          ...currentProfile,
          posts_count: Math.max(0, (currentProfile.posts_count || 0) - 1),
        };
      });
    });

    return () => subscription.remove();
  }, []);

  const handleFollowToggle = async () => {
    if (!profile?.username || followLoading) {
      return;
    }

    setFollowLoading(true);

    try {
      const response = await userService.follow(profile.username);
      const isNowFollowing = response.action === 'followed';

      setProfile((currentProfile) => {
        if (!currentProfile) {
          return currentProfile;
        }

        return {
          ...currentProfile,
          is_following: isNowFollowing,
          followers_count: Math.max(
            0,
            (currentProfile.followers_count || 0) + (isNowFollowing ? 1 : -1)
          ),
        };
      });
    } catch (followError) {
      setError(followError instanceof Error ? followError.message : 'Erreur pendant le suivi');
    } finally {
      setFollowLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Se deconnecter', 'Veux-tu vraiment te deconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: () => logout() },
    ]);
  };

  const handleSaveProfile = async () => {
    if (savingProfile) {
      return;
    }

    const trimmedUsername = profileForm.username.trim();
    const trimmedEmail = profileForm.email.trim();
    const trimmedBio = profileForm.bio.trim();

    if (!trimmedUsername) {
      setError("Le nom d'utilisateur est obligatoire.");
      return;
    }

    setSavingProfile(true);
    setError('');

    try {
      const updatedUser = await userService.updateProfile({
        username: trimmedUsername,
        email: trimmedEmail,
        bio: trimmedBio,
      });

      setProfile((currentProfile) => ({
        ...(currentProfile || {}),
        ...updatedUser,
      }));
      setProfileForm({
        username: updatedUser?.username || '',
        email: updatedUser?.email || '',
        bio: updatedUser?.bio || '',
      });
      setUser(updatedUser);
      setIsEditingProfile(false);
      await refreshUser();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Impossible de modifier le profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDeletePost = async (postId) => {
    if (!isOwnProfile || deletingPostId) {
      return;
    }

    const postToDelete = posts.find((post) => post.id === postId);
    if (!postToDelete) {
      return;
    }

    Alert.alert(
      'Supprimer le post',
      'Cette publication sera supprimee definitivement.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingPostId(postId);
              setError('');
              await postService.deletePost(postId);
              emitPostDeleted(postId);
            } catch (deleteError) {
              const message =
                deleteError instanceof Error
                  ? deleteError.message
                  : 'Impossible de supprimer ce post.';
              setError(message);
              Alert.alert('Erreur', message);
            } finally {
              setDeletingPostId(null);
            }
          },
        },
      ],
    );
  };

  const renderPostItem = ({ item }) => (
    <View style={styles.postCard}>
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() =>
          navigation.navigate('ImmersiveReader', {
            posts,
            initialIndex: posts.findIndex((post) => post.id === item.id),
          })
        }
      >
        <Text style={styles.postText}>{item.content}</Text>
        {item.audio_url ? (
          <View style={styles.audioBadge}>
            <Music2 color={COLORS.accentText} size={12} />
            <Text style={styles.audioBadgeText}>{item.audio_title || 'Audio'}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
      <View style={styles.postFooter}>
        <Text style={styles.postDate}>{item.created_at_formatted || 'Maintenant'}</Text>
        <View style={styles.postActions}>
          <View style={styles.postLikes}>
            <Heart color={COLORS.textSecondary} size={14} />
            <Text style={styles.likesCount}>{item.likes_count || 0}</Text>
          </View>
          {isOwnProfile ? (
            <TouchableOpacity
              style={styles.deletePostButton}
              onPress={() => handleDeletePost(item.id)}
              disabled={deletingPostId === item.id}
            >
              {deletingPostId === item.id ? (
                <ActivityIndicator size="small" color={COLORS.error} />
              ) : (
                <>
                  <Trash2 color={COLORS.error} size={14} />
                  <Text style={styles.deletePostText}>Supprimer</Text>
                </>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );

  const handleAvatarPress = async () => {
    if (!isOwnProfile || avatarLoading) {
      return;
    }

    try {
      const ImagePicker = await import("expo-image-picker");
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      const hasLibraryAccess =
        permission?.granted || permission?.accessPrivileges === "limited";

      if (!hasLibraryAccess) {
        Alert.alert("Permission requise", "Autorise l'acces a tes photos pour choisir une image de profil.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (result.canceled || !result.assets?.[0]) {
        return;
      }

      setAvatarLoading(true);
      setError("");
      const updatedUser = await userService.updateProfileAvatar(result.assets[0]);

      setProfile((currentProfile) => ({
        ...(currentProfile || {}),
        ...updatedUser,
      }));
      setUser(updatedUser);
      await refreshUser();
    } catch (avatarError) {
      const message =
        avatarError instanceof Error
          ? avatarError.message
          : "Impossible de mettre a jour la photo de profil.";
      setError(message);
      Alert.alert("Erreur", message);
    } finally {
      setAvatarLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={COLORS.text} />
        </View>
      </SafeAreaView>
    );
  }

  const profileUser = profile || user;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          {isOwnProfile ? (
            <TouchableOpacity onPress={handleLogout} style={styles.headerAction}>
              <LogOut color={COLORS.text} size={24} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <ChevronLeft color={COLORS.text} size={24} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.profileInfo}>
          <View style={styles.avatarContainer}>
            <TouchableOpacity
              activeOpacity={isOwnProfile ? 0.85 : 1}
              onPress={handleAvatarPress}
              disabled={!isOwnProfile || avatarLoading}
              style={styles.avatarButton}
            >
              <Image
                source={{
                  uri:
                    profileUser?.avatar ||
                    `https://ui-avatars.com/api/?name=${profileUser?.username || 'User'}&background=random`,
                }}
                style={styles.avatar}
              />
              {isOwnProfile ? (
                <View style={styles.avatarEditBadge}>
                  {avatarLoading ? (
                    <ActivityIndicator size="small" color={COLORS.text} />
                  ) : (
                    <Camera color={COLORS.text} size={16} />
                  )}
                </View>
              ) : null}
            </TouchableOpacity>
          </View>
          <Text style={styles.username}>{profileUser?.username}</Text>
          <Text style={styles.handle}>@{profileUser?.username?.toLowerCase()}</Text>

          <TouchableOpacity
            style={styles.followButton}
            onPress={isOwnProfile ? () => setIsEditingProfile((current) => !current) : handleFollowToggle}
            disabled={followLoading || savingProfile}
          >
            <Text style={styles.followButtonText}>
              {isOwnProfile
                ? isEditingProfile
                  ? 'Fermer la modification'
                  : 'Modifier le profil'
                : followLoading
                  ? 'Chargement...'
                  : profile?.is_following
                    ? 'Se desabonner'
                    : "S'abonner"}
            </Text>
          </TouchableOpacity>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile?.posts_count || 0}</Text>
              <Text style={styles.statLabel}>PUBLICATIONS</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile?.followers_count || 0}</Text>
              <Text style={styles.statLabel}>ABONNES</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{profile?.following_count || 0}</Text>
              <Text style={styles.statLabel}>ABONNEMENTS</Text>
            </View>
          </View>

          <Text style={styles.bio}>
            {profile?.bio || "Capturer l'ephemere en 280 caracteres. Explorateur de silences et de bruits urbains."}
          </Text>

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {isOwnProfile && isEditingProfile ? (
            <View style={styles.editCard}>
              <Text style={styles.editTitle}>Modifier le profil</Text>

              <Text style={styles.inputLabel}>Nom d'utilisateur</Text>
              <TextInput
                value={profileForm.username}
                onChangeText={(value) =>
                  setProfileForm((currentForm) => ({ ...currentForm, username: value }))
                }
                autoCapitalize="none"
                style={styles.input}
                placeholder="Ton pseudo"
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.inputLabel}>Email</Text>
              <TextInput
                value={profileForm.email}
                onChangeText={(value) =>
                  setProfileForm((currentForm) => ({ ...currentForm, email: value }))
                }
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
                placeholder="ton@email.com"
                placeholderTextColor={COLORS.textSecondary}
              />

              <Text style={styles.inputLabel}>Bio</Text>
              <TextInput
                value={profileForm.bio}
                onChangeText={(value) =>
                  setProfileForm((currentForm) => ({ ...currentForm, bio: value }))
                }
                multiline
                textAlignVertical="top"
                style={[styles.input, styles.bioInput]}
                placeholder="Parle un peu de toi"
                placeholderTextColor={COLORS.textSecondary}
              />

              <View style={styles.editActions}>
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => {
                    setIsEditingProfile(false);
                    setProfileForm({
                      username: profileUser?.username || '',
                      email: profileUser?.email || '',
                      bio: profileUser?.bio || '',
                    });
                    setError('');
                  }}
                >
                  <X color={COLORS.text} size={16} />
                  <Text style={styles.secondaryButtonText}>Annuler</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleSaveProfile}
                  disabled={savingProfile}
                >
                  {savingProfile ? (
                    <ActivityIndicator size="small" color={COLORS.accentText} />
                  ) : (
                    <>
                      <Save color={COLORS.accentText} size={16} />
                      <Text style={styles.primaryButtonText}>Enregistrer</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.contentSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Ecrits Recents</Text>
            <View style={styles.viewOptions}>
              <Grid color={COLORS.text} size={20} style={{ marginRight: 12 }} />
              <List color={COLORS.textSecondary} size={20} />
            </View>
          </View>

          <FlatList
            data={posts}
            keyExtractor={(item) => item.id.toString()}
            renderItem={renderPostItem}
            scrollEnabled={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>Aucune publication pour le moment.</Text>
              </View>
            }
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  headerAction: {
    padding: SPACING.xs,
  },
  profileInfo: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  avatarContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#FFD700',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  avatarButton: {
    width: 90,
    height: 90,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
  },
  avatarEditBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  username: {
    color: COLORS.text,
    fontSize: 24,
    fontWeight: '700',
  },
  handle: {
    color: COLORS.textSecondary,
    fontSize: 14,
    marginBottom: SPACING.lg,
  },
  followButton: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    marginBottom: SPACING.xl,
    width: '100%',
    alignItems: 'center',
  },
  followButtonText: {
    color: COLORS.accentText,
    fontWeight: '700',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: SPACING.xl,
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    letterSpacing: 1,
  },
  bio: {
    color: COLORS.text,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: SPACING.xl,
  },
  errorText: {
    color: COLORS.error,
    fontSize: 12,
    textAlign: 'center',
  },
  editCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginTop: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  editTitle: {
    color: COLORS.text,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: SPACING.md,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: SPACING.xs,
    marginTop: SPACING.sm,
    alignSelf: 'flex-start',
  },
  input: {
    width: '100%',
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    color: COLORS.text,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  bioInput: {
    minHeight: 96,
  },
  editActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.lg,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginRight: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  secondaryButtonText: {
    color: COLORS.text,
    marginLeft: SPACING.xs,
    fontWeight: '600',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginLeft: SPACING.sm,
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: SPACING.sm,
    backgroundColor: COLORS.accent,
  },
  primaryButtonText: {
    color: COLORS.accentText,
    marginLeft: SPACING.xs,
    fontWeight: '700',
  },
  contentSection: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.lg,
    borderTopRightRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    minHeight: 400,
    marginTop: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    color: COLORS.text,
    fontSize: 20,
    fontWeight: '700',
  },
  viewOptions: {
    flexDirection: 'row',
  },
  postCard: {
    backgroundColor: COLORS.text,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
  },
  postText: {
    color: COLORS.accentText,
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 24,
    marginBottom: SPACING.md,
  },
  audioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,0,0,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.12)',
    borderRadius: BORDER_RADIUS.full,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    marginBottom: SPACING.md,
  },
  audioBadgeText: {
    color: COLORS.accentText,
    fontSize: 11,
    fontWeight: '700',
    marginLeft: SPACING.xs,
  },
  postFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  postActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  postDate: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  postLikes: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likesCount: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginLeft: 4,
  },
  deletePostButton: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: SPACING.md,
  },
  deletePostText: {
    color: COLORS.error,
    fontSize: 12,
    marginLeft: SPACING.xs,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: SPACING.xl,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
  },
});

export default ProfileScreen;
