'use client';

import { FormEvent, useState } from 'react';
import { useMutation, useQuery } from '@apollo/client/react';
import { Box, Button, Card, Center, Field, Flex, Heading, Input, Spinner, Stack, Text } from '@chakra-ui/react';
import { AdminShell } from '@/src/components/AdminShell';
import { AppIcon } from '@/src/components/AppIcon';
import { CreateCreatorDocument, CreatorsDocument, DeleteCreatorDocument, UpdateCreatorDocument } from '@/src/gql/graphql';

export default function CreatorsPage() {
  return <AdminShell title="크리에이터 관리"><CreatorManagement /></AdminShell>;
}

function CreatorManagement() {
  const creators = useQuery(CreatorsDocument);
  const [createCreator, createState] = useMutation(CreateCreatorDocument);
  const [updateCreator, updateState] = useMutation(UpdateCreatorDocument);
  const [deleteCreator, deleteState] = useMutation(DeleteCreatorDocument);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [error, setError] = useState('');
  const list = creators.data?.creators ?? [];
  const filtered = list.filter((creator) => creator.name.toLocaleLowerCase('ko-KR').includes(search.trim().toLocaleLowerCase('ko-KR')));
  const busy = createState.loading || updateState.loading || deleteState.loading;

  async function create(event: FormEvent) {
    event.preventDefault();
    if (!name.trim() || busy) return;
    setError('');
    try {
      await createCreator({ variables: { input: { name: name.trim() } } });
      setName('');
      await creators.refetch();
    } catch (e) { setError(e instanceof Error ? e.message : '크리에이터 등록에 실패했습니다.'); }
  }
  async function save(id: string) {
    if (!editName.trim() || busy) return;
    setError('');
    try {
      await updateCreator({ variables: { input: { id, name: editName.trim() } } });
      setEditingId(null);
      await creators.refetch();
    } catch (e) { setError(e instanceof Error ? e.message : '이름을 수정하지 못했습니다.'); }
  }
  async function remove(id: string, creatorName: string) {
    if (busy || !window.confirm(`“${creatorName}” 크리에이터를 삭제하시겠습니까?`)) return;
    setError('');
    try {
      await deleteCreator({ variables: { id } });
      if (editingId === id) setEditingId(null);
      await creators.refetch();
    } catch (e) { setError(e instanceof Error ? e.message : '크리에이터를 삭제하지 못했습니다.'); }
  }

  return <Stack gap="24px">
    <Card.Root borderRadius="card" boxShadow="card" border="none">
      <Card.Header px={{ base: '20px', md: '24px' }} py="16px" borderBottom="1px solid #ECECEF"><Heading fontSize="17px" color="navy.700">크리에이터 등록</Heading></Card.Header>
      <Card.Body p={{ base: '20px', md: '24px' }}>
        <Text fontSize="14px" color="textSecondary" mb="18px">등록한 크리에이터는 모든 캠페인에서 선택해 전용 링크를 발급할 수 있습니다.</Text>
        <form onSubmit={create}><Flex align="end" gap="10px" wrap="wrap"><Field.Root required maxW="360px"><Field.Label fontSize="14px" fontWeight="600">이름 또는 채널명</Field.Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="예: @winter" maxLength={191} borderRadius="field" borderColor="#DCDCE1" /></Field.Root><Button type="submit" loading={createState.loading} disabled={!name.trim() || busy} bg="brand.500" color="white" borderRadius="button" _hover={{ bg: 'brand.600' }}>크리에이터 등록</Button></Flex></form>
      </Card.Body>
    </Card.Root>
    {error && <Box role="alert" bg="#F4F4F5" border="1px solid #DCDCE1" borderRadius="10px" px="16px" py="12px" fontSize="14px">{error}</Box>}
    <Card.Root borderRadius="card" boxShadow="card" border="none"><Card.Body p={{ base: '20px', md: '24px' }}>
      <Flex align="center" justify="space-between" gap="14px" wrap="wrap" mb="20px"><Flex align="center" gap="8px"><Heading fontSize="17px">크리에이터 목록</Heading>{!creators.loading && !creators.error && <Text color="textSecondary" fontSize="14px">{filtered.length}</Text>}</Flex><Input aria-label="크리에이터 검색" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="크리에이터 검색" maxW={{ base: '100%', sm: '240px' }} h="40px" borderRadius="full" borderColor="#E5E5E9" /></Flex>
      {creators.loading ? <Center py="32px"><Spinner color="brand.500" /></Center> : creators.error ? <Flex gap="12px" wrap="wrap" align="center"><Text fontSize="14px">목록을 불러오지 못했습니다.</Text><Button size="sm" variant="outline" onClick={() => creators.refetch()}>다시 시도</Button></Flex> : list.length === 0 ? <Flex direction="column" align="center" textAlign="center" gap="10px" py="32px"><Center w="48px" h="48px" borderRadius="full" bg="#F4F4F5" color="textSecondary"><AppIcon name="users" /></Center><Text fontWeight="700">등록된 크리에이터가 없습니다</Text><Text fontSize="14px" color="textSecondary">위에서 크리에이터를 등록해 주세요.</Text></Flex> : filtered.length === 0 ? <Text textAlign="center" py="28px" fontSize="14px" color="textSecondary">검색 결과가 없습니다.</Text> : <Stack gap="0">{filtered.map((creator) => <Flex key={creator.id} align="center" justify="space-between" gap="12px" wrap="wrap" py="14px" borderBottom="1px solid #ECECEF"><Flex align="center" gap="12px" minW="0" flex="1"><Center w="38px" h="38px" flexShrink="0" borderRadius="full" bg="#F1F1F3" color="navy.500"><AppIcon name="user" width="19" height="19" /></Center><Box minW="0" flex="1">{editingId === creator.id ? <Input aria-label="크리에이터 이름 수정" value={editName} maxLength={191} onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void save(creator.id); } if (e.key === 'Escape') setEditingId(null); }} autoFocus maxW="320px" h="38px" /> : <Text fontSize="14px" fontWeight="700" overflowWrap="anywhere">{creator.name}</Text>}<Text fontSize="12px" color="textSecondary" mt="3px">등록일 {new Date(creator.createdAt).toLocaleDateString('ko-KR')}</Text></Box></Flex><Flex gap="8px">{editingId === creator.id ? <><Button size="sm" bg="brand.500" color="white" disabled={!editName.trim() || busy} onClick={() => save(creator.id)}>저장</Button><Button size="sm" variant="outline" disabled={busy} onClick={() => setEditingId(null)}>취소</Button></> : <><Button size="sm" variant="outline" disabled={busy} aria-label={`${creator.name} 이름 수정`} onClick={() => { setError(''); setEditingId(creator.id); setEditName(creator.name); }}>수정</Button><Button size="sm" variant="outline" disabled={busy} aria-label={`${creator.name} 삭제`} onClick={() => remove(creator.id, creator.name)}>삭제</Button></>}</Flex></Flex>)}</Stack>}
    </Card.Body></Card.Root>
  </Stack>;
}
