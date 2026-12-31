'use client';

import { ChangeEvent, FormEvent, Suspense, useState } from 'react';
import NextLink from 'next/link';
import { useParams } from 'next/navigation';
import { useLazyQuery, useMutation, useQuery } from '@apollo/client/react';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import {
  Badge,
  Box,
  Button,
  Card,
  Center,
  Checkbox,
  Field,
  Flex,
  Grid,
  Heading,
  Input,
  Link,
  NativeSelect,
  SimpleGrid,
  Spinner,
  Stack,
  Table,
  Text,
  Textarea,
} from '@chakra-ui/react';
import {
  CampaignDocument,
  CampaignStatsDocument,
  CampaignStatus,
  Channel,
  CreateCreatorLinkDocument,
  CreateFormDocument,
  CreatorsDocument,
  CreatorStatsDocument,
  ExportLeadsCsvDocument,
  ExtractFormFieldsDocument,
  FormDocument,
  FormFieldInput,
  GenerateLinksDocument,
  LeadContactDocument,
  LinksDocument,
  SetCampaignTemplateDocument,
  SubmissionsDocument,
  TemplatesDocument,
  ToggleCampaignFavoriteDocument,
  UpdateCampaignStatusDocument,
} from '@/src/gql/graphql';
import type { SubmissionsQuery } from '@/src/gql/graphql';

const CREATOR_CHANNELS: Channel[] = [
  Channel.Instagram,
  Channel.X,
  Channel.Youtube,
  Channel.Threads,
];
import { AdminShell } from '@/src/components/AdminShell';
import { AppIcon } from '@/src/components/AppIcon';
import { ScrollableTable } from '@/src/components/ScrollableTable';

const PUBLIC_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? 'http://localhost:4000';
const STATUSES: CampaignStatus[] = [CampaignStatus.Draft, CampaignStatus.Live, CampaignStatus.Closed];
const FIELD_TYPES = ['text', 'email', 'tel', 'textarea'];
const FIELD_LABELS: Record<string, string> = { text: '짧은 답변', email: '이메일', tel: '전화번호', textarea: '긴 답변' };
const STATUS_LABEL: Record<string, string> = { draft: '준비 중', live: '진행 중', closed: '종료' };
const CHANNEL_PALETTE: Record<string, string> = {
  instagram: 'gray',
  x: 'gray',
  youtube: 'gray',
  threads: 'purple',
  direct: 'blue',
};

export default function CampaignDetailPage() {
  return (
    <Suspense
      fallback={
        <Center h="100vh" bg="#F7F7F5">
          <Spinner size="xl" color="brand.500" borderWidth="3px" />
        </Center>
      }
    >
      <CampaignDetail />
    </Suspense>
  );
}

function CopyButton({ text }: { text: string }) {
  const [copyState, setCopyState] = useState<'idle' | 'done' | 'error'>('idle');
  return (
    <Button
      size="sm"
      variant="subtle"
      colorPalette="brand"
      borderRadius="12px"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopyState('done');
        } catch {
          setCopyState('error');
        }
        setTimeout(() => setCopyState('idle'), 2000);
      }}
    >
      {copyState === 'done' ? '복사됨' : copyState === 'error' ? '복사 실패' : '복사'}
    </Button>
  );
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  return <Flex align="center" gap="12px" wrap="wrap"><Text fontSize="14px" color="textSecondary">데이터를 불러오지 못했습니다.</Text><Button size="sm" variant="outline" borderRadius="button" onClick={onRetry}>다시 시도</Button></Flex>;
}

function Metric({ label, value, icon }: { label: string; value: number | string; icon: 'eye' | 'users' | 'inbox' | 'chart' }) {
  return (
    <Card.Root borderRadius="card" boxShadow="card" border="none">
      <Card.Body p={{ base: '14px', md: '22px' }}>
        <Flex align="center" gap={{ base: '10px', md: '18px' }} minW="0">
          <Center
            w={{ base: '40px', md: '56px' }}
            h={{ base: '40px', md: '56px' }}
            borderRadius="full"
            flexShrink="0"
            bg="#F7F7F5"
            color="brand.500"
          >
            <AppIcon name={icon} width="22" height="22" />
          </Center>
          <Box>
            <Text fontSize="13px" color="textSecondary" fontWeight="600" mb="6px">
              {label}
            </Text>
            <Heading fontSize={{ base: '20px', md: '28px' }} color="navy.700" fontWeight="700" lineHeight="1.2">
              {value}
            </Heading>
          </Box>
        </Flex>
      </Card.Body>
    </Card.Root>
  );
}

type LeadRowData = SubmissionsQuery['submissions'][number];

function LeadRow({ row }: { row: LeadRowData }) {
  const [reveal, { data, loading }] = useLazyQuery(LeadContactDocument);
  const full = data?.leadContact;
  return (
    <Table.Row bg="transparent">
      <Table.Cell color="textSecondary" fontSize="13px">
        {new Date(row.createdAt).toLocaleString('ko-KR')}
      </Table.Cell>
      <Table.Cell>
        <Badge colorPalette={CHANNEL_PALETTE[row.channel] ?? 'gray'} borderRadius="full" px="10px">
          {row.channel}
        </Badge>
      </Table.Cell>
      <Table.Cell color="navy.700">{full?.name ?? row.name ?? '-'}</Table.Cell>
      <Table.Cell color="navy.700">{full?.email ?? row.email ?? '-'}</Table.Cell>
      <Table.Cell color="navy.700">{full?.phone ?? row.phone ?? '-'}</Table.Cell>
      <Table.Cell>
        {full ? (
          <Badge colorPalette="green" variant="subtle" borderRadius="full" px="10px">
            원문 표시됨
          </Badge>
        ) : (
          <Button
            size="sm"
            variant="subtle"
            colorPalette="brand"
            borderRadius="12px"
            loading={loading}
            onClick={() => reveal({ variables: { submissionId: row.id } })}
          >
            원문 보기
          </Button>
        )}
      </Table.Cell>
    </Table.Row>
  );
}

function CampaignDetail() {
  const params = useParams<{ id: string }>();
  const id = params.id;

  const campaign = useQuery(CampaignDocument, { variables: { id }, skip: !id });
  const templates = useQuery(TemplatesDocument, { skip: !campaign.data?.campaign?.templateId });
  const form = useQuery(FormDocument, { variables: { campaignId: id }, skip: !id, errorPolicy: 'all' });
  const links = useQuery(LinksDocument, { variables: { campaignId: id }, skip: !id });
  const stats = useQuery(CampaignStatsDocument, { variables: { campaignId: id }, skip: !id });
  const creatorStats = useQuery(CreatorStatsDocument, { variables: { campaignId: id }, skip: !id });
  const creators = useQuery(CreatorsDocument, { skip: !id });
  const submissions = useQuery(SubmissionsDocument, { variables: { campaignId: id }, skip: !id });

  const [updateStatus, statusState] = useMutation(UpdateCampaignStatusDocument);
  const [createForm, createFormState] = useMutation(CreateFormDocument);
  const [generateLinks, genState] = useMutation(GenerateLinksDocument);
  const [createCreatorLink, creatorLinkState] = useMutation(CreateCreatorLinkDocument);
  const [exportCsv, exportState] = useLazyQuery(ExportLeadsCsvDocument, { fetchPolicy: 'network-only' });
  const [setCampaignTemplate, setTemplateState] = useMutation(SetCampaignTemplateDocument);
  const [extractFields] = useLazyQuery(ExtractFormFieldsDocument, { fetchPolicy: 'network-only' });
  const [toggleFavorite] = useMutation(ToggleCampaignFavoriteDocument);

  const [fields, setFields] = useState<FormFieldInput[]>([
    { key: 'email', label: '이메일', type: 'email', required: true },
    { key: 'name', label: '이름', type: 'text', required: true },
  ]);
  const [slug, setSlug] = useState('');
  const [linkCreatorId, setLinkCreatorId] = useState('');
  const [linkChannel, setLinkChannel] = useState<Channel>(Channel.Instagram);
  const [htmlName, setHtmlName] = useState('');
  const [htmlRaw, setHtmlRaw] = useState('');
  const [htmlNotice, setHtmlNotice] = useState('');
  const [editingHtml, setEditingHtml] = useState(false);
  const [err, setErr] = useState('');

  const c = campaign.data?.campaign;
  const currentTemplate = templates.data?.templates.find((template) => template.id === c?.templateId);
  const existingForm = form.data?.form ?? null;
  // The API uses a GraphQL 404 for a campaign without a form. Other errors
  // should not be presented as an invitation to create a duplicate form.
  const formNotFound = CombinedGraphQLErrors.is(form.error) && form.error.errors.length > 0 && form.error.errors.every((error) => {
    const original = error.extensions?.originalError as { statusCode?: number } | undefined;
    return error.extensions?.code === 'NOT_FOUND' || original?.statusCode === 404 || error.message === '폼을 찾을 수 없습니다.';
  });
  const formLoadError = Boolean(form.error && !formNotFound);

  const s = stats.data?.campaignStats;
  const linkList = links.data?.links ?? [];
  const creatorList = creators.data?.creators ?? [];
  const creatorStatList = creatorStats.data?.creatorStats ?? [];
  const subList = submissions.data?.submissions ?? [];

  async function onStatus(status: CampaignStatus) {
    setErr('');
    try {
      await updateStatus({ variables: { input: { id, status } } });
      await Promise.all([campaign.refetch(), stats.refetch()]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '상태 변경 실패');
    }
  }

  function onHtmlFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setHtmlRaw(String(reader.result ?? ''));
      if (!htmlName.trim()) setHtmlName(file.name.replace(/\.html?$/i, ''));
    };
    reader.readAsText(file);
  }

  async function onSetHtml(e: FormEvent) {
    e.preventDefault();
    setErr('');
    setHtmlNotice('');
    const name = htmlName.trim();
    const raw = htmlRaw.trim();
    if (!name || !raw) return;
    try {
      await setCampaignTemplate({ variables: { input: { campaignId: id, name, rawHtml: raw } } });
      if (!existingForm) {
        const res = await extractFields({ variables: { rawHtml: raw } });
        const extracted = res.data?.extractFormFields ?? [];
        if (extracted.length > 0) {
          setFields(extracted.map((f) => ({ key: f.key, label: f.label, type: f.type, required: f.required })));
          setHtmlNotice(`HTML에서 입력 필드 ${extracted.length}개를 추출해 아래 ‘공개 폼’에 채웠습니다. 확인 후 폼을 생성하세요.`);
        }
      }
      await Promise.all([campaign.refetch(), templates.refetch()]);
      setEditingHtml(false);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'HTML 연결 실패');
    }
  }

  async function onToggleFavorite() {
    setErr('');
    try {
      await toggleFavorite({ variables: { campaignId: id } });
      await campaign.refetch();
    } catch (e) {
      setErr(e instanceof Error ? e.message : '즐겨찾기 변경 실패');
    }
  }

  async function onExport() {
    setErr('');
    try {
      const res = await exportCsv({ variables: { campaignId: id } });
      const csv = res.data?.exportLeadsCsv;
      if (!csv) return;
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `leads-${id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'CSV 내보내기 실패');
    }
  }

  async function onCreateForm(e: FormEvent) {
    e.preventDefault();
    setErr('');
    try {
      await createForm({ variables: { input: { campaignId: id, fields, publicSlug: slug.trim() || undefined } } });
      await Promise.all([form.refetch(), links.refetch()]);
    } catch (e) {
      setErr(e instanceof Error ? e.message : '폼 생성 실패');
    }
  }

  async function onGenerate() {
    setErr('');
    try {
      await generateLinks({ variables: { campaignId: id } });
      await links.refetch();
    } catch (e) {
      setErr(e instanceof Error ? e.message : '링크 생성 실패');
    }
  }

  async function onCreateCreatorLink() {
    setErr('');
    if (!linkCreatorId) return;
    try {
      await createCreatorLink({
        variables: { input: { campaignId: id, creatorId: linkCreatorId, channel: linkChannel } },
      });
      await links.refetch();
    } catch (e) {
      setErr(e instanceof Error ? e.message : '크리에이터 링크 생성 실패');
    }
  }

  function updateField(i: number, patch: Partial<FormFieldInput>) {
    setFields((prev) => prev.map((f, idx) => (idx === i ? { ...f, ...patch } : f)));
  }

  const publicUrl = existingForm ? `${PUBLIC_ORIGIN}/f/${existingForm.publicSlug}` : '';

  if (campaign.loading) return <AdminShell title="캠페인"><Center py="80px"><Spinner color="brand.500" /></Center></AdminShell>;
  if (campaign.error || !c) return <AdminShell title="캠페인"><Card.Root borderRadius="card" boxShadow="card" border="none"><Card.Body p="26px"><Heading fontSize="18px" mb="12px">캠페인을 불러오지 못했습니다</Heading><LoadError onRetry={() => { void campaign.refetch(); }} /></Card.Body></Card.Root></AdminShell>;

  return (
    <AdminShell title={c?.name ?? '캠페인'}>
      <Flex align="center" gap="12px" mb="24px" wrap="wrap">
        <Link asChild color="brand.500" fontWeight="600" fontSize="14px">
          <NextLink href="/">← 대시보드</NextLink>
        </Link>
        <NativeSelect.Root width="auto" minW="118px" size="sm" disabled={statusState.loading}>
          <NativeSelect.Field
            value={c.status}
            onChange={(event) => onStatus(event.target.value as CampaignStatus)}
            aria-label="캠페인 상태"
            borderRadius="10px"
            borderColor="#DCDCE1"
            bg="white"
            fontWeight="600"
          >
            {STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
          </NativeSelect.Field>
          <NativeSelect.Indicator />
        </NativeSelect.Root>
        {c && (
          <Box
            as="button"
            onClick={onToggleFavorite}
            lineHeight="0"
            aria-label={c.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            aria-pressed={c.isFavorite}
            title={c.isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
          >
            <AppIcon name="star" filled={c.isFavorite} width="20" height="20" color={c.isFavorite ? '#111113' : '#A0A0A7'} />
          </Box>
        )}
      </Flex>

      {err && (
        <Box bg="#F4F4F5" color="navy.700" border="1px solid #DCDCE1" role="alert" px="16px" py="12px" borderRadius="16px" fontSize="14px" fontWeight="500" mb="24px">
          {err}
        </Box>
      )}
      {htmlNotice && (
        <Box bg="#EAF7EF" color="#1E7E45" border="1px solid #BFE6CD" role="status" px="16px" py="12px" borderRadius="16px" fontSize="14px" fontWeight="500" mb="24px">
          {htmlNotice}
        </Box>
      )}

      <Box as="nav" aria-label="캠페인 섹션" overflowX="auto" mb="24px" borderBottom="1px solid #E5E5E9">
        <Flex gap={{ base: '20px', md: '28px' }} minW="max-content">
          {[
            { href: '#campaign-overview', label: '개요' },
            { href: '#campaign-settings', label: '캠페인 설정' },
            { href: '#public-form', label: '공개 폼' },
            { href: '#creator-performance', label: '성과' },
            { href: '#lead-list', label: '신청자' },
          ].map((item) => (
            <Link key={item.href} href={item.href} display="block" py="12px" color="navy.500" fontSize="14px" fontWeight="600" whiteSpace="nowrap" _hover={{ color: 'navy.700', textDecoration: 'none' }}>
              {item.label}
            </Link>
          ))}
        </Flex>
      </Box>

      <Stack gap="24px">
        <SimpleGrid id="campaign-overview" scrollMarginTop="96px" columns={{ base: 2, lg: 4 }} gap="20px">
          <Metric icon="eye" label="방문" value={s?.visits ?? '–'} />
          <Metric icon="users" label="방문자" value={s?.visitors ?? '–'} />
          <Metric icon="inbox" label="신청" value={s?.submissions ?? '–'} />
          <Metric icon="chart" label="전환율" value={s ? `${(s.conversionRate * 100).toFixed(1)}%` : '–'} />
        </SimpleGrid>

        <Card.Root id="campaign-settings" scrollMarginTop="96px" borderRadius="card" boxShadow="card" border="none">
          <Card.Header px={{ base: '20px', md: '24px' }} py="16px" borderBottom="1px solid #ECECEF">
            <Flex justify="space-between" align="center" gap="12px" wrap="wrap">
              <Flex align="center" gap="10px">
                <Heading size="md" color="navy.700">랜딩 HTML</Heading>
                <Badge colorPalette={c.templateId ? 'green' : 'gray'} variant="subtle" borderRadius="full" px="10px">
                  {c.templateId ? '연결됨' : '미연결'}
                </Badge>
              </Flex>
              {!editingHtml && (
                <Button
                  size="sm"
                  variant="outline"
                  borderRadius="button"
                  disabled={Boolean(c.templateId && (templates.loading || templates.error || !currentTemplate))}
                  onClick={() => {
                    setHtmlName(currentTemplate?.name ?? '');
                    setHtmlRaw(currentTemplate?.rawHtml ?? '');
                    setErr('');
                    setEditingHtml(true);
                  }}
                >
                  {c.templateId ? 'HTML 수정' : 'HTML 연결하기'}
                </Button>
              )}
            </Flex>
          </Card.Header>
          <Card.Body p={{ base: '20px', md: '24px' }}>
            <Text fontSize="14px" lineHeight="1.6" color="textSecondary" mb="18px">
              공개 폼 상단에 표시될 랜딩 페이지를 확인하세요.
            </Text>
            {editingHtml ? (
              <form onSubmit={onSetHtml}>
                <Stack gap="14px">
                  <Field.Root>
                    <Field.Label fontWeight="600" fontSize="14px" color="navy.700">.html 파일 업로드</Field.Label>
                    <input type="file" accept=".html,text/html" onChange={onHtmlFile} style={{ fontSize: '14px' }} />
                    <Text fontSize="12px" color="textSecondary" mt="4px">AI로 만든 .html 파일을 올리면 아래 HTML 칸이 채워집니다. 직접 붙여넣어도 됩니다.</Text>
                  </Field.Root>
                  <Field.Root required>
                    <Field.Label fontWeight="600" fontSize="14px" color="navy.700">이름</Field.Label>
                    <Input value={htmlName} onChange={(event) => setHtmlName(event.target.value)} placeholder="무료 체험 랜딩 페이지" maxW="360px" borderRadius="field" borderColor="#DCDCE1" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 1px #111113' }} />
                  </Field.Root>
                  <Field.Root required>
                    <Field.Label fontWeight="600" fontSize="14px" color="navy.700">HTML</Field.Label>
                    <Textarea value={htmlRaw} onChange={(event) => setHtmlRaw(event.target.value)} placeholder="<section>...</section>" rows={8} borderRadius="field" borderColor="#DCDCE1" fontFamily="mono" fontSize="13px" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 1px #111113' }} />
                  </Field.Root>
                  <Text fontSize="13px" color="textSecondary">저장하면 표시할 수 없는 HTML이 자동으로 정리되고, HTML 안의 입력란(input·textarea)을 공개 폼 필드로 자동 추출합니다.</Text>
                  <Flex gap="10px" wrap="wrap">
                    <Button type="submit" loading={setTemplateState.loading} bg="brand.500" color="white" borderRadius="button" fontWeight="600" _hover={{ bg: 'brand.600' }}>저장</Button>
                    <Button type="button" variant="outline" borderRadius="button" disabled={setTemplateState.loading} onClick={() => { setEditingHtml(false); setErr(''); }}>취소</Button>
                  </Flex>
                </Stack>
              </form>
            ) : !c.templateId ? (
              <Flex direction="column" align="center" justify="center" textAlign="center" minH="180px" border="1px dashed #DCDCE1" borderRadius="12px" bg="#FAFAFA" p="24px" gap="8px">
                <Text fontSize="15px" fontWeight="700" color="navy.700">연결된 랜딩 HTML이 없습니다</Text>
                <Text fontSize="14px" color="textSecondary">HTML을 연결하면 이곳에서 미리 볼 수 있습니다.</Text>
              </Flex>
            ) : templates.loading && !currentTemplate ? (
              <Center minH="180px"><Spinner color="brand.500" /></Center>
            ) : templates.error ? (
              <LoadError onRetry={() => { void templates.refetch(); }} />
            ) : currentTemplate ? (
              <Box border="1px solid #E5E5E9" borderRadius="12px" overflow="hidden" bg="white">
                <Flex align="center" justify="space-between" gap="12px" px="16px" py="10px" bg="#F7F7F8" borderBottom="1px solid #E5E5E9">
                  <Text fontSize="13px" color="textSecondary" fontWeight="600" truncate>{currentTemplate.name} · 미리보기</Text>
                  <Text fontSize="12px" color="textSecondary" flexShrink="0">읽기 전용</Text>
                </Flex>
                <iframe title="랜딩 HTML 미리보기" sandbox="" referrerPolicy="no-referrer" srcDoc={currentTemplate.safeHtml} style={{ display: 'block', width: '100%', height: '420px', border: 0, background: 'white' }} />
              </Box>
            ) : (
              <Text fontSize="14px" color="textSecondary">연결된 랜딩 HTML을 찾을 수 없습니다.</Text>
            )}
          </Card.Body>
        </Card.Root>

        <Card.Root id="public-form" scrollMarginTop="96px" borderRadius="card" boxShadow="card" border="none">
          <Card.Header px={{ base: '20px', md: '24px' }} py="16px" borderBottom="1px solid #ECECEF"><Heading size="md" color="navy.700">공개 폼</Heading></Card.Header>
          <Card.Body p={{ base: '20px', md: '24px' }}>
            {form.loading ? (
              <Spinner color="brand.500" />
            ) : formLoadError ? (
              <LoadError onRetry={() => { void form.refetch(); }} />
            ) : existingForm ? (
              <Stack gap="16px">
                <Flex align="center" gap="10px" wrap="wrap">
                  <Text fontSize="13px" color="textSecondary" fontWeight="600">
                    공개 주소
                  </Text>
                  <Input readOnly value={publicUrl} maxW="420px" borderRadius="field" borderColor="#DCDCE1" bg="#F7F7F5" />
                  <CopyButton text={publicUrl} />
                  <Link asChild color="brand.500" fontWeight="600" fontSize="14px">
                    <a href={publicUrl} target="_blank" rel="noreferrer">
                      열기 ↗
                    </a>
                  </Link>
                </Flex>
                <Flex gap="8px" wrap="wrap">
                  {existingForm.fields.map((f) => (
                    <Badge key={f.key} colorPalette="brand" variant="subtle" borderRadius="full" px="10px" py="4px">
                      {f.label} · {f.type}
                      {f.required ? ' *' : ''}
                    </Badge>
                  ))}
                </Flex>
              </Stack>
            ) : (
              <form onSubmit={onCreateForm}>
                <Stack gap="18px">
                  <Field.Root>
                    <Field.Label fontWeight="600" fontSize="14px" color="navy.700">
                      공개 슬러그 (비우면 자동 생성)
                    </Field.Label>
                    <Input
                      value={slug}
                      onChange={(e) => setSlug(e.target.value)}
                      placeholder="winter-trial"
                      maxW="320px"
                      borderRadius="field"
                      borderColor="#DCDCE1"
                      _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 1px #111113' }}
                    />
                  </Field.Root>

                  <Box>
                    <Text fontSize="13px" fontWeight="600" color="textSecondary" mb="10px">
                      폼 필드
                    </Text>
                    <Stack gap="10px">
                      {fields.map((f, i) => (
                        <Grid
                          key={i}
                          templateColumns={{ base: '1fr', md: '1fr 1fr 150px auto auto' }}
                          gap="10px"
                          alignItems="center"
                          p={{ base: '14px', md: '0' }}
                          border={{ base: '1px solid #EEEEF1', md: 'none' }}
                          borderRadius="10px"
                        >
                          <Input
                            placeholder="필드 키 (예: email)"
                            aria-label={`${i + 1}번째 필드 키`}
                            value={f.key}
                            onChange={(e) => updateField(i, { key: e.target.value })}
                            borderRadius="12px"
                            borderColor="#DCDCE1"
                          />
                          <Input
                            placeholder="표시 이름 (예: 이메일)"
                            aria-label={`${i + 1}번째 필드 이름`}
                            value={f.label}
                            onChange={(e) => updateField(i, { label: e.target.value })}
                            borderRadius="12px"
                            borderColor="#DCDCE1"
                          />
                          <NativeSelect.Root>
                            <NativeSelect.Field
                              value={f.type}
                              aria-label={`${i + 1}번째 필드 유형`}
                              onChange={(e) => updateField(i, { type: e.target.value })}
                              borderRadius="12px"
                              borderColor="#DCDCE1"
                            >
                              {FIELD_TYPES.map((t) => (
                                <option key={t} value={t}>
                                  {FIELD_LABELS[t] ?? t}
                                </option>
                              ))}
                            </NativeSelect.Field>
                            <NativeSelect.Indicator />
                          </NativeSelect.Root>
                          <Checkbox.Root
                            checked={f.required}
                            onCheckedChange={(d) => updateField(i, { required: !!d.checked })}
                          >
                            <Checkbox.HiddenInput />
                            <Checkbox.Control />
                            <Checkbox.Label fontSize="13px" color="textSecondary">
                              필수
                            </Checkbox.Label>
                          </Checkbox.Root>
                          <Button
                            type="button"
                            variant="ghost"
                            colorPalette="gray"
                            aria-label={`${i + 1}번째 필드 삭제`}
                            onClick={() => setFields((p) => p.filter((_, idx) => idx !== i))}
                          >
                            <AppIcon name="close" width="18" height="18" />
                          </Button>
                        </Grid>
                      ))}
                    </Stack>
                    <Button
                      type="button"
                      variant="subtle"
                      colorPalette="brand"
                      borderRadius="12px"
                      mt="12px"
                      onClick={() => setFields((p) => [...p, { key: '', label: '', type: 'text', required: false }])}
                    >
                      + 필드 추가
                    </Button>
                  </Box>

                  <Button
                    type="submit"
                    loading={createFormState.loading}
                    alignSelf="flex-start"
                    bg="brand.500"
                    color="white"
                    borderRadius="button"
                    fontWeight="600"
                    _hover={{ bg: 'brand.600' }}
                  >
                    공개 폼 생성
                  </Button>
                </Stack>
              </form>
            )}
          </Card.Body>
        </Card.Root>

        {existingForm && (
          <Card.Root borderRadius="card" boxShadow="card" border="none">
            <Card.Body p="26px">
              <Flex justify="space-between" align="center" mb="18px">
                <Heading size="md" color="navy.700">
                  배포 링크
                </Heading>
                <Button
                  onClick={onGenerate}
                  loading={genState.loading}
                  bg="brand.500"
                  color="white"
                  borderRadius="button"
                  fontWeight="600"
                  _hover={{ bg: 'brand.600' }}
                >
                  채널 링크 생성
                </Button>
              </Flex>
              {links.loading ? <Spinner color="brand.500" size="sm" /> : links.error ? <LoadError onRetry={() => { void links.refetch(); }} /> : linkList.length === 0 ? (
                <Text fontSize="14px" color="textSecondary">
                  아직 링크가 없습니다. “채널 링크 생성”을 누르세요.
                </Text>
              ) : (
                <Stack gap="10px">
                  {linkList.map((l) => (
                    <Flex key={l.id} align="center" gap="10px" wrap="wrap">
                      <Badge
                        colorPalette={CHANNEL_PALETTE[l.channel] ?? 'gray'}
                        borderRadius="full"
                        px="10px"
                        minW="92px"
                        justifyContent="center"
                      >
                        {l.channel}
                      </Badge>
                      <Badge
                        colorPalette={l.creatorName ? 'teal' : 'gray'}
                        variant="subtle"
                        borderRadius="full"
                        px="10px"
                        minW="92px"
                        justifyContent="center"
                      >
                        {l.creatorName ?? '공식'}
                      </Badge>
                      <Input readOnly value={l.url} flex="1" minW="240px" borderRadius="field" borderColor="#DCDCE1" bg="#F7F7F5" fontSize="13px" />
                      <CopyButton text={l.url} />
                    </Flex>
                  ))}
                </Stack>
              )}

              <Box mt="20px" pt="20px" borderTopWidth="1px" borderColor="#F7F7F5">
                <Text fontSize="13px" fontWeight="600" color="textSecondary" mb="10px">
                  크리에이터 전용 링크 발급
                </Text>
                {creators.loading ? <Spinner color="brand.500" size="sm" /> : creators.error ? <LoadError onRetry={() => { void creators.refetch(); }} /> : creatorList.length === 0 ? (
                  <Text fontSize="13px" color="textSecondary">먼저 <Link asChild color="navy.700" fontWeight="700" textDecoration="underline"><NextLink href="/creators">크리에이터 관리</NextLink></Link>에서 등록해 주세요.</Text>
                ) : (
                  <Flex gap="10px" wrap="wrap" align="center">
                    <NativeSelect.Root maxW="200px">
                      <NativeSelect.Field
                        value={linkCreatorId}
                        onChange={(e) => setLinkCreatorId(e.target.value)}
                        borderRadius="field"
                        borderColor="#DCDCE1"
                      >
                        <option value="">크리에이터 선택</option>
                        {creatorList.map((cr) => (
                          <option key={cr.id} value={cr.id}>
                            {cr.name}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                    <NativeSelect.Root maxW="160px">
                      <NativeSelect.Field
                        value={linkChannel}
                        onChange={(e) => setLinkChannel(e.target.value as Channel)}
                        borderRadius="field"
                        borderColor="#DCDCE1"
                      >
                        {CREATOR_CHANNELS.map((ch) => (
                          <option key={ch} value={ch}>
                            {ch}
                          </option>
                        ))}
                      </NativeSelect.Field>
                      <NativeSelect.Indicator />
                    </NativeSelect.Root>
                    <Button
                      onClick={onCreateCreatorLink}
                      loading={creatorLinkState.loading}
                      disabled={!linkCreatorId}
                      variant="subtle"
                      colorPalette="brand"
                      borderRadius="button"
                      fontWeight="600"
                    >
                      링크 발급
                    </Button>
                  </Flex>
                )}
              </Box>
            </Card.Body>
          </Card.Root>
        )}

        <Grid id="creator-performance" scrollMarginTop="96px" templateColumns={{ base: 'minmax(0, 1fr)', '2xl': 'repeat(2, minmax(0, 1fr))' }} gap="20px">
        <Card.Root borderRadius="card" boxShadow="card" border="none">
          <Card.Header px={{ base: '20px', md: '24px' }} py="16px" borderBottom="1px solid #ECECEF"><Heading size="md" color="navy.700">크리에이터별 성과</Heading></Card.Header>
          <Card.Body p={{ base: '20px', md: '24px' }}>
            {creatorStats.loading ? (
              <Spinner color="brand.500" />
            ) : creatorStats.error ? (
              <LoadError onRetry={() => { void creatorStats.refetch(); }} />
            ) : creatorStatList.length === 0 ? (
              <Text fontSize="14px" color="textSecondary">
                데이터 없음
              </Text>
            ) : (
              <ScrollableTable label="크리에이터별 성과 표"><Table.Root size="md" minW="600px" css={{ '& th, & td': { whiteSpace: 'nowrap' } }}>
                <Table.Header>
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">크리에이터</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">방문</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">방문자</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">신청</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">전환율</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {creatorStatList.map((cr) => (
                    <Table.Row key={cr.creatorId ?? 'unattributed'} bg="transparent">
                      <Table.Cell>
                        <Badge
                          colorPalette={cr.creatorId ? 'teal' : 'gray'}
                          variant="subtle"
                          borderRadius="full"
                          px="10px"
                        >
                          {cr.creatorName}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell color="navy.700">{cr.visits}</Table.Cell>
                      <Table.Cell color="navy.700">{cr.visitors}</Table.Cell>
                      <Table.Cell color="navy.700">{cr.submissions}</Table.Cell>
                      <Table.Cell color="navy.700" fontWeight="600">
                        {(cr.conversionRate * 100).toFixed(1)}%
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root></ScrollableTable>
            )}
          </Card.Body>
        </Card.Root>

        <Card.Root borderRadius="card" boxShadow="card" border="none">
          <Card.Header px={{ base: '20px', md: '24px' }} py="16px" borderBottom="1px solid #ECECEF"><Heading size="md" color="navy.700">채널별 성과</Heading></Card.Header>
          <Card.Body p={{ base: '20px', md: '24px' }}>
            {stats.loading ? (
              <Spinner color="brand.500" />
            ) : stats.error || !s ? (
              <LoadError onRetry={() => { void stats.refetch(); }} />
            ) : s.byChannel.length === 0 ? (
              <Text fontSize="14px" color="textSecondary">
                데이터 없음
              </Text>
            ) : (
              <>
              <Box mb="24px">
                <Text fontSize="13px" fontWeight="600" color="textSecondary" mb="4px">채널별 방문 수</Text>
                <Text fontSize="12px" color="textSecondary" mb="14px">가장 방문이 많은 채널을 기준으로 비교합니다.</Text>
                <Stack gap="12px">
                  {s.byChannel.map((ch) => {
                    const maximum = Math.max(...s.byChannel.map((item) => item.visits), 0);
                    return (
                      <Flex key={ch.channel} align="center" gap="12px" fontSize="13px">
                        <Text w="76px" flexShrink="0" color="navy.700" truncate>{ch.channel}</Text>
                        <Box h="8px" flex="1" minW="0" bg="#EEEEF1" borderRadius="full" overflow="hidden" aria-hidden="true">
                          <Box h="100%" w={`${maximum > 0 ? (ch.visits / maximum) * 100 : 0}%`} bg="#333338" borderRadius="full" transition="width .25s ease" />
                        </Box>
                        <Text minW="36px" textAlign="right" color="navy.700" fontWeight="700" fontVariantNumeric="tabular-nums">{ch.visits.toLocaleString('ko-KR')}</Text>
                      </Flex>
                    );
                  })}
                </Stack>
              </Box>
              <ScrollableTable label="채널별 성과 표"><Table.Root size="md" minW="600px" css={{ '& th, & td': { whiteSpace: 'nowrap' } }}>
                <Table.Header>
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">채널</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">방문</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">방문자</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">신청</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">전환율</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {s.byChannel.map((ch) => (
                    <Table.Row key={ch.channel} bg="transparent">
                      <Table.Cell>
                        <Badge colorPalette={CHANNEL_PALETTE[ch.channel] ?? 'gray'} borderRadius="full" px="10px">
                          {ch.channel}
                        </Badge>
                      </Table.Cell>
                      <Table.Cell color="navy.700">{ch.visits}</Table.Cell>
                      <Table.Cell color="navy.700">{ch.visitors}</Table.Cell>
                      <Table.Cell color="navy.700">{ch.submissions}</Table.Cell>
                      <Table.Cell color="navy.700" fontWeight="600">
                        {(ch.conversionRate * 100).toFixed(1)}%
                      </Table.Cell>
                    </Table.Row>
                  ))}
                </Table.Body>
              </Table.Root></ScrollableTable>
              </>
            )}
          </Card.Body>
        </Card.Root>
        </Grid>

        <Card.Root id="lead-list" scrollMarginTop="96px" borderRadius="card" boxShadow="card" border="none">
          <Card.Body p="26px">
            <Flex justify="space-between" align="center" mb="4px" gap="12px" wrap="wrap">
              <Heading size="md" color="navy.700">
                신청자 ({subList.length})
              </Heading>
              <Button
                size="sm"
                variant="subtle"
                colorPalette="brand"
                borderRadius="12px"
                loading={exportState.loading}
                disabled={subList.length === 0}
                onClick={onExport}
              >
                CSV 내보내기
              </Button>
            </Flex>
            <Text fontSize="14px" lineHeight="1.6" color="textSecondary" mb="14px">
              개인정보는 저장 시 암호화되며 기본은 마스킹 표시됩니다. “원문 보기”로 복호화합니다. CSV 내보내기는 복호화된 전체 신청자 명단을 내려받으며 감사 로그에 기록됩니다.
            </Text>
            {submissions.loading ? (
              <Spinner color="brand.500" />
            ) : submissions.error ? (
              <LoadError onRetry={() => { void submissions.refetch(); }} />
            ) : subList.length === 0 ? (
              <Text fontSize="14px" color="textSecondary">
                아직 신청이 없습니다.
              </Text>
            ) : (
              <ScrollableTable label="신청자 목록 표"><Table.Root size="md" minW="600px" css={{ '& th, & td': { whiteSpace: 'nowrap' } }}>
                <Table.Header>
                  <Table.Row bg="transparent">
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">일시</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">채널</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">이름</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">이메일</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">연락처</Table.ColumnHeader>
                    <Table.ColumnHeader color="textSecondary" fontSize="12px">원문</Table.ColumnHeader>
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {subList.map((row) => (
                    <LeadRow key={row.id} row={row} />
                  ))}
                </Table.Body>
              </Table.Root></ScrollableTable>
            )}
          </Card.Body>
        </Card.Root>
      </Stack>
    </AdminShell>
  );
}
