'use client';

import { FormEvent, useState } from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { useMutation } from '@apollo/client/react';
import { Box, Button, Card, Field, Flex, Heading, Input, Stack, Text } from '@chakra-ui/react';
import { AdminShell } from '@/src/components/AdminShell';
import { CampaignsDocument, CreateCampaignDocument } from '@/src/gql/graphql';

export default function NewCampaignPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [createCampaign, { loading }] = useMutation(CreateCampaignDocument);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName || loading) return;
    setError('');
    try {
      const result = await createCampaign({ variables: { input: { name: trimmedName } }, refetchQueries: [CampaignsDocument] });
      const id = result.data?.createCampaign?.id;
      if (id) router.push(`/campaigns/${id}`);
      else setError('캠페인을 생성하지 못했습니다. 다시 시도해 주세요.');
    } catch (e) {
      setError(e instanceof Error ? e.message : '캠페인 생성 실패');
    }
  }

  return (
    <AdminShell title="새 캠페인">
      <Stack gap="24px" maxW="760px">
        <Box><Heading fontSize="22px" color="navy.700">새 캠페인 만들기</Heading><Text fontSize="14px" color="textSecondary" mt="6px">캠페인 이름을 입력하고 관리를 시작하세요.</Text></Box>
        <Card.Root borderRadius="card" boxShadow="card" border="none">
          <Card.Header px={{ base: '20px', md: '24px' }} py="16px" borderBottom="1px solid #ECECEF"><Heading fontSize="17px" color="navy.700">기본 정보</Heading></Card.Header>
          <Card.Body p={{ base: '20px', md: '24px' }}>
            <form onSubmit={onSubmit}>
              <Stack gap="20px">
                {error && <Box role="alert" bg="#F4F4F5" color="navy.700" border="1px solid #DCDCE1" px="16px" py="12px" borderRadius="10px" fontSize="14px">{error}</Box>}
                <Field.Root required><Field.Label fontWeight="600" fontSize="14px" color="navy.700">캠페인 이름</Field.Label><Input value={name} onChange={(event) => setName(event.target.value)} placeholder="예: 12월 신규 신청자" borderRadius="field" borderColor="#DCDCE1" _focus={{ borderColor: 'brand.500', boxShadow: '0 0 0 1px #111113' }} /></Field.Root>
                <Text fontSize="13px" color="textSecondary">생성 후 캠페인 대시보드에서 랜딩 페이지와 공개 폼을 설정할 수 있습니다.</Text>
                <Flex gap="10px" wrap="wrap"><Button type="submit" loading={loading} disabled={!name.trim()} bg="brand.500" color="white" borderRadius="button" _hover={{ bg: 'brand.600' }}>캠페인 생성</Button><Button asChild variant="outline" borderRadius="button"><NextLink href="/">취소</NextLink></Button></Flex>
              </Stack>
            </form>
          </Card.Body>
        </Card.Root>
      </Stack>
    </AdminShell>
  );
}
