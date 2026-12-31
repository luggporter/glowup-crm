'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import NextLink from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useQuery } from '@apollo/client/react';
import { Box, Center, Flex, Heading, HStack, Link, Spinner, Stack, Text } from '@chakra-ui/react';
import { CampaignsDocument } from '@/src/gql/graphql';
import { AppIcon } from '@/src/components/AppIcon';
import { useLogout, useRequireAuth } from '@/src/lib/useAuth';

function Sidebar({ pathname, email, onLogout, compact = false, onNavigate, onCompact, onClose }: { pathname: string; email: string; onLogout: () => void; compact?: boolean; onNavigate?: () => void; onCompact?: () => void; onClose?: () => void }) {
  const campaigns = useQuery(CampaignsDocument);
  const campList = campaigns.data?.campaigns ?? [];
  const [expanded, setExpanded] = useState(true);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!accountOpen) return;
    const dismiss = (event: PointerEvent) => { if (!accountRef.current?.contains(event.target as Node)) setAccountOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setAccountOpen(false); accountRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded]')?.focus(); } };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', escape); };
  }, [accountOpen]);
  const activeCampaign = pathname.startsWith('/campaigns/');

  return (
    <Flex h="100%" direction="column" bg="white">
      <Flex h="75px" minH="75px" align="center" justify={compact ? 'center' : 'space-between'} px={compact ? '0' : '24px'}>
        <Link asChild _hover={{ textDecoration: 'none' }} aria-label="대시보드로 이동">
          <NextLink href="/" onClick={onNavigate}>
            <HStack gap="10px" whiteSpace="nowrap"><Image src="/brand/glowup-rizz-logo.svg" alt="Glow Up Rizz" width={compact ? 42 : 63} height={compact ? 24 : 36} style={{ filter: 'invert(1)', display: 'block' }} />{!compact && <Text fontSize="13px" fontWeight="700" letterSpacing="0.02em" color="textSecondary">CRM</Text>}</HStack>
          </NextLink>
        </Link>
        {!compact && (onClose ? <Box as="button" aria-label="메뉴 닫기" onClick={onClose} color="navy.500" lineHeight="0"><AppIcon name="close" width="19" height="19" /></Box> : <Box as="button" aria-label="사이드바 크기 변경" onClick={onCompact} color="navy.500" lineHeight="0"><AppIcon name="menu" width="19" height="19" /></Box>)}
      </Flex>
      <Box overflowY="auto" px={compact ? '10px' : '15px'} pb="24px" flex="1">
        {!compact && <Text px="10px" pt="12px" pb="10px" color="textSecondary" fontSize="11px" fontWeight="700" letterSpacing="0.06em">워크스페이스</Text>}
        <Flex h="46px" align="center" borderRadius="10px" bg={pathname === '/' || activeCampaign ? '#F2F2F4' : 'transparent'} color={pathname === '/' || activeCampaign ? 'navy.700' : 'textSecondary'} _hover={{ bg: '#F7F7F8', color: 'navy.700' }}>
          <Link asChild flex="1" minW="0" h="100%" display="flex" alignItems="center" justifyContent={compact ? 'center' : 'flex-start'} px={compact ? '0' : '16px'} _hover={{ textDecoration: 'none' }}>
            <NextLink href="/" onClick={onNavigate} aria-current={pathname === '/' ? 'page' : undefined} title={compact ? '캠페인 대시보드' : undefined}><HStack gap="15px"><AppIcon name="campaign" width="19" height="19" />{!compact && <Text fontSize="15px" fontWeight="600">캠페인</Text>}</HStack></NextLink>
          </Link>
          {!compact && <Flex as="button" w="46px" h="46px" flexShrink="0" align="center" justify="center" onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={expanded ? '캠페인 목록 접기' : '캠페인 목록 펼치기'} borderRadius="10px" _hover={{ bg: '#E9E9EC' }}><Text fontSize="19px" lineHeight="1">{expanded ? '−' : '+'}</Text></Flex>}
        </Flex>
        {!compact && expanded && <Box ml="25px" my="6px" pl="14px" borderLeft="1px solid #E5E5E9">
          {campaigns.loading ? <Spinner ml="14px" size="sm" color="brand.500" /> : campaigns.error ? <Text px="14px" py="8px" fontSize="13px" color="textSecondary">목록을 불러오지 못했습니다.</Text> : campList.length === 0 ? <Text px="14px" py="8px" fontSize="13px" color="textSecondary">생성된 캠페인이 없습니다.</Text> : <Stack gap="0">{campList.map((campaign) => {
            const active = pathname === `/campaigns/${campaign.id}`;
            return <Link key={campaign.id} asChild display="block" _hover={{ textDecoration: 'none' }}><NextLink href={`/campaigns/${campaign.id}`} onClick={onNavigate} aria-current={active ? 'page' : undefined}><Flex align="center" gap="8px" px="14px" py="9px" color={active ? 'navy.700' : 'textSecondary'} _hover={{ color: 'navy.700' }}><Text fontSize="14px" fontWeight={active ? '700' : '500'} truncate>{campaign.name}</Text>{campaign.isFavorite && <AppIcon name="star" filled width="13" height="13" />}</Flex></NextLink></Link>;
          })}</Stack>}
        </Box>}
        <Link asChild display="block" mt="6px" _hover={{ textDecoration: 'none' }}>
          <NextLink href="/creators" onClick={onNavigate} aria-current={pathname.startsWith('/creators') ? 'page' : undefined} title={compact ? '크리에이터 관리' : undefined}>
            <Flex h="46px" align="center" justify={compact ? 'center' : 'flex-start'} gap="15px" px={compact ? '0' : '16px'} borderRadius="10px" bg={pathname.startsWith('/creators') ? '#F2F2F4' : 'transparent'} color={pathname.startsWith('/creators') ? 'navy.700' : 'textSecondary'} _hover={{ bg: '#F7F7F8', color: 'navy.700' }}><AppIcon name="users" width="19" height="19" />{!compact && <Text fontSize="15px" fontWeight="600">크리에이터 관리</Text>}</Flex>
          </NextLink>
        </Link>
      </Box>
      <Box ref={accountRef} position="relative" borderTop="1px solid #ECECEF" p={compact ? '14px 10px' : '14px 15px'}>
        {accountOpen && !compact && <Box position="absolute" bottom="calc(100% + 4px)" left="15px" right="15px" bg="white" border="1px solid #E5E5E9" borderRadius="12px" boxShadow="raised" p="8px" zIndex="2">
          <Box px="10px" py="8px"><Text fontSize="11px" color="textSecondary" mb="3px">로그인 계정</Text><Text fontSize="13px" fontWeight="600" color="navy.700" overflowWrap="anywhere">{email}</Text></Box>
          <Box as="button" w="100%" textAlign="left" px="10px" py="9px" borderRadius="8px" fontSize="13px" fontWeight="600" color="navy.700" _hover={{ bg: '#F2F2F4' }} onClick={onLogout}>로그아웃</Box>
        </Box>}
        <Flex as="button" w="100%" align="center" justify={compact ? 'center' : 'flex-start'} gap="12px" px={compact ? '0' : '8px'} py="6px" borderRadius="10px" _hover={{ bg: '#F7F7F8' }} aria-label="계정 메뉴" aria-expanded={accountOpen && !compact} onClick={() => { if (compact) { onCompact?.(); setAccountOpen(true); } else setAccountOpen(!accountOpen); }}>
          <Center w="36px" h="36px" flexShrink="0" borderRadius="full" bg="#E9E9EC" color="navy.700" fontWeight="700" fontSize="14px">{email.slice(0, 1).toUpperCase()}</Center>
          {!compact && <Box minW="0" flex="1" textAlign="left"><Text fontSize="13px" fontWeight="700" color="navy.700" truncate>{email}</Text><Text fontSize="12px" color="textSecondary">계정 관리</Text></Box>}
          {!compact && <Text color="textSecondary" fontSize="18px" aria-hidden="true">···</Text>}
        </Flex>
      </Box>
    </Flex>
  );
}

function Topbar({ title, compact, action, onMenu, onCompact }: { title: string; compact: boolean; action?: ReactNode; onMenu: () => void; onCompact: () => void }) {
  return <Flex as="header" position="sticky" top="0" zIndex="5" h="75px" align="center" justify="space-between" gap="12px" px={{ base: '18px', md: '36px' }} bg="rgba(247,247,245,.94)" backdropFilter="blur(12px)">
    <HStack minW="0" gap="14px"><Box as="button" display={{ base: 'block', xl: 'none' }} aria-label="메뉴 열기" onClick={onMenu} color="navy.700" lineHeight="0"><AppIcon name="menu" /></Box><Box as="button" display={{ base: 'none', xl: compact ? 'block' : 'none' }} aria-label="사이드바 크기 변경" onClick={onCompact} color="navy.500" lineHeight="0"><AppIcon name="menu" width="19" height="19" /></Box><Heading fontSize={{ base: '19px', md: '22px' }} lineHeight="1.3" fontWeight="700" color="navy.700" truncate>{title}</Heading></HStack>
    {action && <Box flexShrink="0">{action}</Box>}
  </Flex>;
}

export function AdminShell({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  const pathname = usePathname();
  const { me, loading } = useRequireAuth();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menuOpen) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = () => Array.from(menuRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []);
    focusable()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setMenuOpen(false); return; }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      if (event.shiftKey && document.activeElement === items[0]) { event.preventDefault(); items[items.length - 1].focus(); }
      else if (!event.shiftKey && document.activeElement === items[items.length - 1]) { event.preventDefault(); items[0].focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { window.removeEventListener('keydown', onKeyDown); document.body.style.overflow = previousOverflow; previousFocus?.focus(); };
  }, [menuOpen]);
  if (loading || !me) return <Center h="100vh" bg="#F7F7F5"><Spinner size="xl" color="brand.500" borderWidth="3px" /></Center>;
  return <Flex bg="#F7F7F5" minH="100vh">
    <Box as="aside" position="fixed" insetY="0" left="0" w={compact ? '72px' : '270px'} borderRight="1px solid #ECECEF" boxShadow="2px 0 8px rgba(17,17,19,.03)" display={{ base: 'none', xl: 'block' }} zIndex="10" overflow="hidden" transition="width .2s ease"><Sidebar pathname={pathname} email={me.email} onLogout={logout} compact={compact} onCompact={() => setCompact(!compact)} /></Box>
    {menuOpen && <Box display={{ base: 'block', xl: 'none' }} position="fixed" inset="0" zIndex="20" bg="blackAlpha.500" animation="horizon-overlay-in .2s ease-out" onClick={() => setMenuOpen(false)}><Box ref={menuRef} role="dialog" aria-modal="true" aria-label="메뉴" position="absolute" insetY="0" left="0" w="270px" bg="white" animation="horizon-drawer-in .2s ease-out" onClick={(event) => event.stopPropagation()}><Sidebar pathname={pathname} email={me.email} onLogout={logout} onNavigate={() => setMenuOpen(false)} onClose={() => setMenuOpen(false)} /></Box></Box>}
    <Box minW="0" flex="1" ml={{ base: '0', xl: compact ? '72px' : '270px' }} transition="margin-left .2s ease"><Topbar title={title} compact={compact} action={action} onMenu={() => setMenuOpen(true)} onCompact={() => setCompact(!compact)} /><Box as="main" px={{ base: '18px', md: '36px' }} pb="56px">{children}</Box></Box>
  </Flex>;
}
