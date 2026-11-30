import { PropsWithChildren } from 'react';

import { Box } from '@/components';
import { FooterBar } from '@/features/footer';
import { Header } from '@/features/header';

import { MainContent } from './MainLayout';

/**
 * Layout for pages reached outside of the application shell (email links,
 * error pages): no left panel, the Mosa top bar and a help-only footer around
 * the content.
 */
export function StandalonePageLayout({ children }: PropsWithChildren) {
  return (
    <Box className="--docs--standalone-page-layout" $minHeight="100dvh">
      <Header withLeftPanel={false} withLogoHeading={false} />
      <MainContent $height="auto" $flex={1} $justify="center">
        {children}
      </MainContent>
      <FooterBar />
    </Box>
  );
}
