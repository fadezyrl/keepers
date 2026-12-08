import React from 'react';
import {Linking, StyleSheet, Text, View} from 'react-native';
import {
  BackHeader,
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
} from '../../components';
import {useCachedDocument} from '../../hooks/useCachedQueries';
import {spacing, surfaces, typography, useThemeColors} from '../../theme';

type DocRoute = 'ClubProtocols' | 'SafetyBriefing' | 'ClubBrochure';

const SLUG_BY_ROUTE: Record<DocRoute, string> = {
  ClubProtocols: 'protocols',
  SafetyBriefing: 'safety-briefing',
  ClubBrochure: 'brochure',
};

export function ClubProtocolsScreen() {
  return <DocumentBody route="ClubProtocols" />;
}

export function SafetyBriefingScreen() {
  return <DocumentBody route="SafetyBriefing" />;
}

export function ClubBrochureScreen() {
  return <DocumentBody route="ClubBrochure" />;
}

function DocumentBody({route}: {route: DocRoute}) {
  const theme = useThemeColors();
  const slug = SLUG_BY_ROUTE[route];
  const docQuery = useCachedDocument(slug);
  const doc = docQuery.data || null;
  const loading = docQuery.isLoading && !doc;
  const error =
    docQuery.isError && !doc
      ? docQuery.error instanceof Error
        ? docQuery.error.message
        : 'Unable to load document.'
      : null;
  const load = async () => {
    await docQuery.refetch();
  };

  const sections = parseDocumentSections(doc?.content || '');

  return (
    <Screen scroll onRefresh={load}>
      <BackHeader title="About" />

      {loading ? <LoadingState /> : null}

      {!loading && error ? (
        <ErrorState
          title="Document unavailable"
          message={error}
          actionLabel="Retry"
          onAction={load}
        />
      ) : null}

      {!loading && !error && !doc?.content?.trim() && !doc?.file_url ? (
        <EmptyState
          title="No content yet"
          message="This club document has not been published."
        />
      ) : null}

      {!loading && !error && doc ? (
        <>
          <Text style={[styles.kicker, {color: theme.textMuted}]}>
            Club document
          </Text>
          <Text style={[styles.title, {color: theme.text}]}>{doc.title}</Text>
          {doc.version ? (
            <Text style={[styles.version, {color: theme.textMuted}]}>
              Version {doc.version}
            </Text>
          ) : null}
          {doc.file_url ? (
            <Button
              label="Open attachment"
              variant="secondary"
              onPress={() => Linking.openURL(doc.file_url!)}
              style={{marginTop: spacing.md}}
            />
          ) : null}
          {sections.length > 0 ? (
            <View style={[surfaces.glassPanel, styles.panel]}>
              {sections.map((section, index) => (
                <View
                  key={section.heading}
                  style={[styles.block, index === 0 && styles.blockFirst]}>
                  {section.heading !== 'Overview' || sections.length > 1 ? (
                    <Text style={[styles.heading, {color: theme.text}]}>
                      {section.heading}
                    </Text>
                  ) : null}
                  <Text style={[styles.body, {color: theme.text}]}>
                    {section.body}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}

function parseDocumentSections(content: string) {
  const trimmed = content.trim();
  if (!trimmed) {
    return [];
  }
  // Support "## Heading" markdown-ish sections; otherwise single body block.
  const parts = trimmed.split(/\n(?=##\s+)/);
  if (parts.length === 1 && !trimmed.startsWith('## ')) {
    return [{heading: 'Overview', body: trimmed}];
  }
  return parts.map((part, index) => {
    const lines = part.trim().split('\n');
    const first = lines[0] || '';
    const heading = first.replace(/^##\s+/, '').trim() || `Section ${index + 1}`;
    const body = lines.slice(1).join('\n').trim() || first.replace(/^##\s+/, '').trim();
    return {heading, body};
  });
}

const styles = StyleSheet.create({
  kicker: {...typography.label},
  title: {...typography.hero, fontSize: 26, marginTop: spacing.xs},
  version: {...typography.caption, marginTop: spacing.xs},
  panel: {
    marginTop: spacing.lg,
    padding: spacing.md,
  },
  block: {marginTop: spacing.md},
  blockFirst: {marginTop: 0},
  heading: {...typography.title, fontSize: 16, marginBottom: spacing.xs},
  body: {...typography.body, lineHeight: 24},
});
