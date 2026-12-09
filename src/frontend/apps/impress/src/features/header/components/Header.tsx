import { Header as UIHeader, UserMenu } from '@gouvfr-lasuite/ui-components';
import { useRouter } from 'next/router';
import { useTranslation } from 'react-i18next';

import { Box } from '@/components';
import { useEditorStore } from '@/docs/doc-editor/stores';
import { useDocStore } from '@/docs/doc-management/stores';
import { usePresenterStore } from '@/docs/doc-presenter/stores';
import { ButtonLogin, gotoLogout, useAuth } from '@/features/auth';
import { LanguagePicker } from '@/features/language/components/LanguagePicker';
import { useLeftPanelStore } from '@/features/left-panel/stores';
import { useResponsiveStore } from '@/stores';

import { AppSwitcherButton } from './AppSwitcherPanel';
import { HeaderLogoLink } from './HeaderLogoLink';

const HeaderRight = () => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const userMenu = user || {
    full_name: t('Guest', {
      description: 'Name displayed for a user not logged in',
    }),
    email: '',
  };

  return (
    <Box $direction="row" $align="center" $gap="xs">
      <AppSwitcherButton />
      <UserMenu
        user={userMenu}
        logout={user ? gotoLogout : undefined}
        actions={<LanguagePicker />}
      />
      {!user && <ButtonLogin />}
    </Box>
  );
};

/**
 * The header sits above the presenter overlay (z-index 1001 vs 1000) so its
 * app switcher stays above the page, so it is hidden while presenting. Mirrors
 * when `PresenterRoot` is active: a manual open or `?view=present` on the doc
 * page (the only page mounting it), not mobile. A deep link only counts once
 * the doc and editor are loaded: until then `PresenterRoot` shows a cover (or
 * keeps it when the doc fails to load) and the header must stay reachable.
 */
const useIsPresenting = () => {
  const router = useRouter();
  const { isMobile } = useResponsiveStore();
  const isOpen = usePresenterStore((state) => state.isOpen);
  const hasEditor = useEditorStore((state) => !!state.editor);
  const hasDoc = useDocStore((state) => !!state.currentDoc);
  const queryString = router.asPath.split('?')[1]?.split('#')[0] ?? '';
  const view =
    router.query.view ?? new URLSearchParams(queryString).get('view');

  const wantsPresent =
    router.pathname === '/docs/[id]' &&
    (Array.isArray(view) ? view[0] : view) === 'present';

  return !isMobile && (isOpen || (wantsPresent && hasEditor && hasDoc));
};

export const Header = ({
  withLeftPanel = true,
  withLogoHeading = true,
}: {
  withLeftPanel?: boolean;
  /** Turn off on pages owning their own h1, so the logo does not compete. */
  withLogoHeading?: boolean;
}) => {
  const { isPanelOpen, togglePanel } = useLeftPanelStore();
  const isPresenting = useIsPresenting();

  return (
    <Box
      className="--docs--header"
      $width="100%"
      $shrink={0}
      $css={`
        position: relative;
        z-index: 1001;
        ${isPresenting ? 'visibility: hidden;' : ''}

        .--docs--header-logo-link img {
          width: 32px !important;
          height: auto !important;
        }

        .--docs--header-logo-link :is(h1, h2, h3, span) {
          font-size: 1.375rem !important;
        }

        ${withLeftPanel ? '' : '.c__header__toggle-menu { display: none !important; }'}
      `}
    >
      <UIHeader
        leftIcon={
          <HeaderLogoLink headingLevel={withLogoHeading ? 'h1' : undefined} />
        }
        rightIcon={<HeaderRight />}
        onTogglePanel={togglePanel}
        isPanelOpen={isPanelOpen}
      />
    </Box>
  );
};
