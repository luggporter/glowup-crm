'use client';

import { useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Box,
  Button,
  Card,
  Center,
  Flex,
  Grid,
  Heading,
  Input,
  Link,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import {
  AuditLogsDocument,
  CampaignsDocument,
  ToggleCampaignFavoriteDocument,
} from '@/src/gql/graphql';
import { AdminShell } from '@/src/components/AdminShell';
import { AppIcon } from '@/src/components/AppIcon';
import { ScrollableTable } from '@/src/components/ScrollableTable';
import NextLink from 'next/link';

const AUDIT_LABEL: Record<string, string> = {
  LOGIN_SUCCESS: '로그인',
  LOGIN_FAILURE: '로그인 실패',
  LOGIN_THROTTLED: '로그인 차단',
  OPERATOR_REGISTER: '회원가입',
  LEAD_REVEAL: '신청자 원문 열람',
  LEAD_EXPORT: '신청자 CSV 내보내기',
};

const STATUS_PALETTE: Record<string, string> = {
  draft: 'gray',
  live: 'green',
  closed: 'gray',
};

export default function DashboardPage() {
  return (
    <AdminShell title="캠페인 대시보드" action={<Button asChild size="sm" bg="brand.500" color="white" borderRadius="button" fontWeight="600" _hover={{ bg: 'brand.600' }}><NextLink href="/campaigns/new">+ 새 캠페인</NextLink></Button>}>
      <Dashboard />
    </AdminShell>
  );
}


function Dashboard() {
  const campaigns = useQuery(CampaignsDocument);
  const audit = useQuery(AuditLogsDocument);
  const [toggleFavorite] = useMutation(ToggleCampaignFavoriteDocument);

  const [search, setSearch] = useState('');
  const [err, setErr] = useState('');

  const campList = campaigns.data?.campaigns ?? [];
  const filteredCampaigns = campList.filter((campaign) => campaign.name.toLocaleLowerCase('ko-KR').includes(search.trim().toLocaleLowerCase('ko-KR')));
  const statusCounts = [
    { label: '준비 중', value: campList.filter((campaign) => campaign.status === 'draft').length },
    { label: '진행 중', value: campList.filter((campaign) => campaign.status === 'live').length },
    { label: '종료', value: campList.filter((campaign) => campaign.status === 'closed').length },
  ];
  const statusMaximum = Math.max(...statusCounts.map((item) => item.value), 1);

  async function onToggleFavorite(campaignId: string) {
    try {
      await toggleFavorite({ variables: { campaignId } });
      await campaigns.refetch();
    } catch (e) {
      setErr(e instanceof Error ? e.message : '즐겨찾기 변경 실패');
    }
  }

  return (
    <Stack gap="24px">
      <Grid templateColumns={{ base: 'minmax(0, 1fr)', xl: 'repeat(2, minmax(0, 1fr))' }} gap="24px">
        <Card.Root borderRadius="card" boxShadow="card" border="none" minW="0">
          <Card.Body p="24px">
            <Flex justify="space-between" align="center" gap="12px" mb="20px"><Heading fontSize="17px" color="navy.700">캠페인 현황</Heading><Text fontSize="13px" color="textSecondary">상태별 캠페인 수</Text></Flex>
            {campaigns.loading ? <Center minH="160px"><Spinner color="brand.500" /></Center> : campaigns.error ? <Text color="textSecondary" fontSize="14px">현황을 불러오지 못했습니다.</Text> : (
              <Flex align="flex-end" justify="space-around" gap="24px" h="180px" pt="16px" borderBottom="1px solid #ECECEF" backgroundImage="repeating-linear-gradient(to bottom, transparent 0, transparent 44px, #ECECEF 44px, #ECECEF 45px)" aria-label={`준비 중 ${statusCounts[0].value}개, 진행 중 ${statusCounts[1].value}개, 종료 ${statusCounts[2].value}개`}>
                {statusCounts.map((item) => <Flex key={item.label} flex="1" maxW="100px" h="100%" direction="column" align="center" justify="flex-end" gap="8px"><Text fontSize="13px" color="navy.700" fontWeight="700">{item.value}</Text><Box w="100%" maxW="54px" h={`${Math.max((item.value / statusMaximum) * 120, item.value ? 4 : 2)}px`} bg={item.value ? '#55555D' : '#E5E5E9'} borderTopRadius="8px" /><Text fontSize="13px" color="textSecondary" whiteSpace="nowrap" mb="-26px">{item.label}</Text></Flex>)}
              </Flex>
            )}
            {!campaigns.loading && !campaigns.error && <Box h="26px" />}
          </Card.Body>
        </Card.Root>
        <SimpleGrid columns={{ base: 2, md: 2 }} gap="24px">
          {[
            { label: '전체 캠페인', value: campList.length, icon: 'campaign' as const },
            { label: '진행 중', value: statusCounts[1].value, icon: 'active' as const },
            { label: '준비 중', value: statusCounts[0].value, icon: 'chart' as const },
            { label: '즐겨찾기', value: campList.filter((campaign) => campaign.isFavorite).length, icon: 'star' as const },
          ].map((metric) => <Card.Root key={metric.label} borderRadius="card" boxShadow="card" border="none"><Card.Body p={{ base: '18px', md: '24px' }}><Flex align="center" gap="14px" mb="18px"><Flex w="44px" h="44px" flexShrink="0" align="center" justify="center" borderRadius="10px" bg="#F1F1F3" color="navy.700"><AppIcon name={metric.icon} width="21" height="21" /></Flex><Text color="navy.700" fontSize="14px" fontWeight="600">{metric.label}</Text></Flex><Text color="navy.700" fontSize="24px" lineHeight="1.25" fontWeight="700">{campaigns.loading || campaigns.error ? '—' : metric.value}</Text><Text color="textSecondary" fontSize="13px" mt="6px">캠페인</Text></Card.Body></Card.Root>)}
        </SimpleGrid>
      </Grid>

      {err && (
        <Box bg="#F4F4F5" color="navy.700" border="1px solid #DCDCE1" role="alert" px="16px" py="12px" borderRadius="16px" fontSize="14px" fontWeight="500">
          {err}
        </Box>
      )}

      <Card.Root borderRadius="card" boxShadow="card" border="none" minW="0">
        <Card.Body p={{ base: '20px', md: '26px' }}>
          <Flex align="center" justify="space-between" gap="14px" wrap="wrap" mb="20px">
            <Flex align="center" gap="8px"><Heading fontSize="17px" color="navy.700">캠페인 목록</Heading>{!campaigns.loading && !campaigns.error && <Text color="textSecondary" fontSize="14px">{filteredCampaigns.length}</Text>}</Flex>
            <Input aria-label="캠페인 검색" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="캠페인 검색" maxW={{ base: '100%', sm: '240px' }} h="40px" borderRadius="full" borderColor="#E5E5E9" />
          </Flex>
          {campaigns.loading ? <Spinner color="brand.500" /> : campaigns.error ? (
            <Flex align="center" justify="space-between" gap="16px" wrap="wrap"><Text color="navy.700" fontSize="14px">캠페인을 불러오지 못했습니다.</Text><Button size="sm" variant="outline" borderRadius="button" onClick={() => campaigns.refetch()}>다시 시도</Button></Flex>
          ) : campList.length === 0 ? (
            <Flex direction="column" align="center" textAlign="center" px="24px" py="32px" gap="10px"><Flex align="center" justify="center" w="48px" h="48px" borderRadius="full" bg="#F7F7F5" color="textSecondary"><AppIcon name="campaign" width="22" height="22" /></Flex><Text color="navy.700" fontSize="15px" fontWeight="700">아직 캠페인이 없습니다</Text><Text color="textSecondary" fontSize="14px">첫 캠페인을 만들고 성과를 관리해 보세요.</Text><NextLink href="/campaigns/new" style={{ color: '#111113', fontSize: '14px', fontWeight: 700 }}>캠페인 만들기</NextLink></Flex>
          ) : filteredCampaigns.length === 0 ? <Text py="28px" textAlign="center" color="textSecondary" fontSize="14px">검색 결과가 없습니다.</Text> : (
            <ScrollableTable label="캠페인 목록 표"><Table.Root minW="650px" size="md"><Table.Header><Table.Row><Table.ColumnHeader w="50px"><Text srOnly>즐겨찾기</Text></Table.ColumnHeader><Table.ColumnHeader>캠페인</Table.ColumnHeader><Table.ColumnHeader>상태</Table.ColumnHeader><Table.ColumnHeader>랜딩 HTML</Table.ColumnHeader><Table.ColumnHeader>생성일</Table.ColumnHeader><Table.ColumnHeader>관리</Table.ColumnHeader></Table.Row></Table.Header><Table.Body>{filteredCampaigns.map((c) => <Table.Row key={c.id}>
              <Table.Cell><Box as="button" onClick={() => onToggleFavorite(c.id)} lineHeight="0" aria-label={c.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'} aria-pressed={c.isFavorite} color={c.isFavorite ? 'navy.700' : 'textSecondary'}><AppIcon name="star" filled={c.isFavorite} width="19" height="19" /></Box></Table.Cell>
              <Table.Cell fontWeight="600" color="navy.700"><NextLink href={`/campaigns/${c.id}`}>{c.name}</NextLink></Table.Cell>
              <Table.Cell><Badge colorPalette={STATUS_PALETTE[c.status] ?? 'gray'} borderRadius="full" px="10px">{({ draft: '준비 중', live: '진행 중', closed: '종료' } as Record<string, string>)[c.status] ?? c.status}</Badge></Table.Cell>
              <Table.Cell color="textSecondary" fontSize="14px">{c.templateId ? '연결됨' : '미연결'}</Table.Cell>
              <Table.Cell color="textSecondary" fontSize="14px" whiteSpace="nowrap">{new Date(c.createdAt).toLocaleDateString('ko-KR')}</Table.Cell>
              <Table.Cell><Link asChild color="navy.700" fontWeight="600" fontSize="14px"><NextLink href={`/campaigns/${c.id}`}>관리하기 →</NextLink></Link></Table.Cell>
            </Table.Row>)}</Table.Body></Table.Root></ScrollableTable>
          )}
        </Card.Body>
      </Card.Root>

      <Card.Root borderRadius="card" boxShadow="card" border="none">
        <Card.Body p="26px">
          <Heading fontSize="18px" color="navy.700" mb="6px">
            최근 활동 로그
          </Heading>
          <Text fontSize="14px" lineHeight="1.6" color="textSecondary" mb="16px">
            로그인·신청자 원문 열람 등 민감 동작이 감사 로그로 기록됩니다.
          </Text>
          {audit.loading ? (
            <Spinner color="brand.500" />
          ) : audit.error ? (
            <Flex align="center" gap="12px" wrap="wrap"><Text fontSize="14px" color="textSecondary">활동 로그를 불러오지 못했습니다.</Text><Button size="sm" variant="outline" onClick={() => audit.refetch()}>다시 시도</Button></Flex>
          ) : (audit.data?.auditLogs ?? []).length === 0 ? (
            <Text fontSize="14px" color="textSecondary">
              아직 기록된 활동이 없습니다.
            </Text>
          ) : (
            <Stack gap="0">
              {(audit.data?.auditLogs ?? []).slice(0, 12).map((log) => (
                <Flex
                  key={log.id}
                  justify="space-between"
                  align="center"
                  py="12px"
                  borderBottomWidth="1px"
                  borderColor="#F7F7F5"
                  gap="12px"
                >
                  <Flex align="center" gap="10px" minW="0">
                    <Badge
                      colorPalette="gray"
                      variant="subtle"
                      borderRadius="full"
                      px="10px"
                      flexShrink="0"
                    >
                      {AUDIT_LABEL[log.action] ?? log.action}
                    </Badge>
                    {log.targetId && (
                      <Text fontFamily="mono" fontSize="12px" color="textSecondary" truncate>
                        {log.targetId.slice(0, 8)}
                      </Text>
                    )}
                  </Flex>
                  <Text fontSize="12px" color="textSecondary" flexShrink="0">
                    {new Date(log.createdAt).toLocaleString('ko-KR')}
                  </Text>
                </Flex>
              ))}
            </Stack>
          )}
        </Card.Body>
      </Card.Root>
    </Stack>
  );
}
